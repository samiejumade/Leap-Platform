'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import {
  Award, RefreshCw, Shield, CheckCircle2, XCircle, Clock,
  AlertTriangle, Wifi, WifiOff, Download, RotateCcw
} from 'lucide-react';

interface Certificate {
  id: string;
  certificateId: string;
  status: string;
  blockchainTxHash: string | null;
  blockchainBlockNum: number | null;
  ipfsHash: string | null;
  issuedAt: string | null;
  createdAt: string;
  student?: { fullName: string; email: string };
  course?: { title: string };
}

type BlockchainStatus = { connected: boolean; signerAddress?: string; node?: string; error?: string };

export default function AdminCertificatesPage() {
  const [certs, setCerts]           = useState<Certificate[]>([]);
  const [bcStatus, setBcStatus]     = useState<BlockchainStatus | null>(null);
  const [loading, setLoading]       = useState(true);
  const [reissuing, setReissuing]   = useState<string | null>(null);
  const [error, setError]           = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [certsRes, bcRes] = await Promise.all([
        api.get('/certificates/admin/all'),
        api.get('/certificates/admin/blockchain-status'),
      ]);
      setCerts(Array.isArray(certsRes.data) ? certsRes.data : []);
      setBcStatus(bcRes.data);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleReissue = async (certId: string) => {
    setReissuing(certId);
    try {
      await api.post(`/certificates/${certId}/reissue`);
      await fetchAll();
    } catch (e: any) {
      alert(`Re-issue failed: ${e.response?.data?.message || e.message}`);
    } finally {
      setReissuing(null);
    }
  };

  const getStatusBadge = (cert: Certificate) => {
    const hasBlockchain = !!cert.blockchainTxHash;
    if (cert.status === 'issued' && hasBlockchain) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700"><CheckCircle2 size={11}/> On-Chain</span>;
    }
    if (cert.status === 'issued' && !hasBlockchain) {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700"><AlertTriangle size={11}/> Issued (No TxHash)</span>;
    }
    if (cert.status === 'failed') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700"><XCircle size={11}/> Failed</span>;
    }
    if (cert.status === 'generating') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700"><Clock size={11}/> Generating</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{cert.status}</span>;
  };

  const canReissue = (cert: Certificate) =>
    cert.status === 'failed' ||
    cert.status === 'generating' ||
    (cert.status === 'issued' && !cert.blockchainTxHash);

  const onChainCount  = certs.filter(c => c.status === 'issued' && c.blockchainTxHash).length;
  const failedCount   = certs.filter(c => c.status === 'failed' || (c.status === 'issued' && !c.blockchainTxHash)).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-title">Certificate Management</h1>
            <p className="text-slate-500 text-sm mt-1">Monitor blockchain issuance and manage certificate records</p>
          </div>
          <button onClick={fetchAll} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Blockchain Status Card */}
        <div className={`glass-card p-4 mb-6 flex items-center gap-4 ${bcStatus?.connected ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
          {bcStatus?.connected ? (
            <><Wifi size={20} className="text-emerald-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-emerald-800">Hyperledger Besu Connected</p>
              <p className="text-xs text-emerald-700 font-mono">Signer: {bcStatus.signerAddress} · Node: {bcStatus.node}</p>
            </div>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full">LIVE</span></>
          ) : (
            <><WifiOff size={20} className="text-red-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Blockchain Not Connected</p>
              <p className="text-xs text-red-700">{bcStatus?.error || 'Check BESU_RPC_URL and SIGNER_PRIVATE_KEY in backend .env'}</p>
            </div>
            <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-1 rounded-full">OFFLINE</span></>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-slate-900">{certs.length}</div>
            <div className="text-sm text-slate-500">Total Certificates</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-emerald-600">{onChainCount}</div>
            <div className="text-sm text-slate-500">Verified On-Chain</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-red-500">{failedCount}</div>
            <div className="text-sm text-slate-500">Need Re-issue</div>
          </div>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>}

        {/* Certificates Table */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <Award size={16} className="text-slate-400" />
            <h2 className="text-base font-semibold text-slate-900">All Certificates ({certs.length})</h2>
          </div>
          {loading ? (
            <div className="p-6 space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : certs.length === 0 ? (
            <div className="text-center py-16">
              <Award size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No certificates found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Certificate ID</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Student</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Course</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Blockchain TX</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certs.map(cert => (
                    <tr key={cert.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-slate-700 font-semibold">{cert.certificateId}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-slate-900 font-medium">{cert.student?.fullName ?? '—'}</p>
                        <p className="text-xs text-slate-500">{cert.student?.email ?? ''}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{cert.course?.title ?? '—'}</td>
                      <td className="px-6 py-4">{getStatusBadge(cert)}</td>
                      <td className="px-6 py-4">
                        {cert.blockchainTxHash ? (
                          <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded">
                            {cert.blockchainTxHash.substring(0, 14)}…
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No tx hash</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {canReissue(cert) && (
                            <button
                              onClick={() => handleReissue(cert.id)}
                              disabled={reissuing === cert.id}
                              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
                            >
                              {reissuing === cert.id ? (
                                <><div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" /> Issuing...</>
                              ) : (
                                <><RotateCcw size={11} /> Re-issue</>
                              )}
                            </button>
                          )}
                          {cert.certificateId && (
                            <a href={`/verify/${cert.certificateId}`} target="_blank"
                              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors">
                              <Shield size={11} /> Verify
                            </a>
                          )}
                          {cert.ipfsHash && (
                            <a href={`https://gateway.pinata.cloud/ipfs/${cert.ipfsHash}`} target="_blank"
                              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-lg transition-colors">
                              <Download size={11} /> PDF
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
