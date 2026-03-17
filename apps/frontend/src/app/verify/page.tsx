'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import { certificatesApi } from '@/lib/api';
import {
  Shield, Search, CheckCircle2, XCircle, AlertTriangle,
  ExternalLink, Download, Copy, Link as LinkIcon, Clock
} from 'lucide-react';

interface VerifyResult {
  verified:      boolean;
  certificateId: string;
  studentName?:  string;
  courseName?:   string;
  institution?:  string;
  issuedAt?:     string;
  ipfsHash?:     string;
  downloadUrl?:  string;
  txHash?:       string;
  reason?:       string;
  blockchain?:   { isValid: boolean; issuedAtTimestamp: string };
}

export default function VerifyPage() {
  const [certId, setCertId]     = useState('');
  const [result, setResult]     = useState<VerifyResult | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [copied, setCopied]     = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const trimmed = certId.trim();
      if (!trimmed) { setError('Please enter a Certificate ID'); return; }
      const res = await certificatesApi.verify(trimmed);
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyTx = () => {
    if (result?.txHash) {
      navigator.clipboard.writeText(result.txHash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return iso; }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 pt-24 pb-16">

        {/* Hero */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Shield size={32} className="text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Verify Certificate</h1>
          <p className="text-slate-400">
            Instantly verify the authenticity of any MetaLearn certificate using Hyperledger Besu blockchain.
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 mb-6">
          <form onSubmit={handleVerify} className="flex gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="cert-id-input"
                type="text"
                value={certId}
                onChange={e => setCertId(e.target.value)}
                placeholder="Enter Certificate ID (e.g. CERT-2026-XXXXXXXX)"
                className="w-full bg-white/10 border border-white/20 rounded-xl pl-9 pr-4 py-3 text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2 text-sm"
            >
              {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> Verifying...</> : 'Verify'}
            </button>
          </form>
          {error && (
            <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle size={14} /> {error}
            </div>
          )}
        </div>

        {/* Result */}
        {result && (
          <div className={`rounded-2xl border p-6 ${
            result.verified
              ? 'bg-emerald-900/30 border-emerald-500/30'
              : 'bg-red-900/30 border-red-500/30'
          }`}>
            {/* Status Header */}
            <div className="flex items-center gap-3 mb-5 pb-5 border-b border-white/10">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${result.verified ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                {result.verified ? <CheckCircle2 size={24} className="text-emerald-400" /> : <XCircle size={24} className="text-red-400" />}
              </div>
              <div>
                <h2 className={`text-lg font-bold ${result.verified ? 'text-emerald-300' : 'text-red-300'}`}>
                  {result.verified ? '✅ Certificate Verified' : '❌ Verification Failed'}
                </h2>
                <p className={`text-sm ${result.verified ? 'text-emerald-400' : 'text-red-400'}`}>
                  {result.verified ? 'This certificate is authentic and recorded on Hyperledger Besu blockchain.' : (result.reason || 'Certificate could not be verified.')}
                </p>
              </div>
            </div>

            {/* Certificate Details */}
            {(result.studentName || result.courseName) && (
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Student</p>
                  <p className="text-white font-semibold">{result.studentName ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Course</p>
                  <p className="text-white font-semibold">{result.courseName ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Institution</p>
                  <p className="text-white font-semibold">{result.institution ?? 'MetaLearn Academy'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Issue Date</p>
                  <p className="text-white font-semibold">{formatDate(result.issuedAt)}</p>
                </div>
              </div>
            )}

            {/* Blockchain Proof */}
            {result.txHash && (
              <div className="bg-white/5 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Shield size={14} className="text-indigo-400" />
                  <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Blockchain Proof</p>
                  {result.blockchain?.isValid && (
                    <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-semibold">Valid</span>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-400">Transaction Hash</p>
                    <button onClick={copyTx} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                      <Copy size={10} /> {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="font-mono text-xs text-slate-300 bg-black/20 p-2 rounded-lg break-all">{result.txHash}</p>
                </div>
              </div>
            )}

            {!result.txHash && result.verified && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-4 flex items-start gap-2">
                <Clock size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-300">Certificate is in our database but blockchain transaction hash is not available. It may still be processing.</p>
              </div>
            )}

            {/* IPFS / Download */}
            <div className="flex gap-3">
              {result.downloadUrl && (
                <a href={result.downloadUrl} target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-xl transition-colors">
                  <Download size={14} /> Download Certificate PDF
                </a>
              )}
              {result.ipfsHash && (
                <a href={`https://gateway.pinata.cloud/ipfs/${result.ipfsHash}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white text-sm rounded-xl transition-colors">
                  <LinkIcon size={14} /> IPFS
                </a>
              )}
            </div>
          </div>
        )}

        {/* Info Boxes */}
        {!result && (
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { label: 'Tamper-Proof', desc: 'Stored permanently on Hyperledger Besu blockchain' },
              { label: 'Instant Verify', desc: 'Real-time on-chain lookup with no intermediary' },
              { label: 'IPFS Storage', desc: 'Certificate PDF pinned to decentralized IPFS network' },
            ].map((item, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                <p className="text-xs font-semibold text-indigo-300 mb-1">{item.label}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
