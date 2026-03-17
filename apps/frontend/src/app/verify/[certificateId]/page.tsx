'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { certificatesApi } from '@/lib/api';
import { Shield, CheckCircle2, XCircle, Loader2, ExternalLink, Download, Award, Calendar, Building2, Hash, Link2 } from 'lucide-react';
import Link from 'next/link';

interface VerificationResult {
  verified:       boolean;
  certificateId?: string;
  studentName?:   string;
  courseName?:    string;
  institution?:   string;
  issuedAt?:      string;
  ipfsHash?:      string;
  downloadUrl?:   string;
  txHash?:        string;
  reason?:        string;
  blockchain?:    { isValid: boolean; issuedAtTimestamp: string };
}

export default function VerifyPage() {
  const params  = useParams();
  const certId  = params?.certificateId as string;
  const [input, setInput]   = useState(certId || '');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(!!certId);

  const verify = async (id?: string) => {
    const target = id || input.trim();
    if (!target) return;
    setLoading(true); setSearched(true);
    try {
      const { data } = await certificatesApi.verify(target);
      setResult(data);
    } catch (err: any) {
      setResult({ verified: false, certificateId: target, reason: err.response?.data?.message || 'Certificate not found' });
    } finally {
      setLoading(false);
    }
  };

  // Auto-verify if certId is in URL
  if (certId && !result && !loading && !searched) verify(certId);

  const ipfsGateway = process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://gateway.pinata.cloud/ipfs';

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-xl bg-slate-950/80 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="font-bold text-white">MetaLearn</span>
          </Link>
          <span className="text-xs text-slate-400 hidden sm:block">🔒 Blockchain-secured certificate verification</span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
        {/* Title */}
        <div className="text-center mb-10">
          <div className="inline-flex w-16 h-16 bg-indigo-600/15 border border-indigo-500/30 rounded-2xl items-center justify-center mb-4">
            <Shield size={28} className="text-indigo-400" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">Certificate Verification</h1>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Enter a certificate ID to verify its authenticity on the Hyperledger Besu blockchain.
            No account required.
          </p>
        </div>

        {/* Search Box */}
        <div className="glass-card p-2 flex gap-2 mb-8 max-w-2xl mx-auto">
          <input id="verify-input" type="text" placeholder="Enter Certificate ID (e.g. CERT-2025-A7K3L9)"
            className="flex-1 bg-transparent text-white placeholder:text-slate-500 px-4 py-3 text-sm focus:outline-none font-mono"
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && verify()} />
          <button id="verify-btn" onClick={() => verify()} disabled={loading || !input.trim()}
            className="btn-primary px-6 flex items-center gap-2 min-w-[110px] justify-center">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <><Shield size={15} /> Verify</>}
          </button>
        </div>

        {/* Result */}
        {result && (
          <div className="max-w-2xl mx-auto">
            {result.verified ? (
              <div className="glass-card overflow-hidden">
                {/* Header */}
                <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <CheckCircle2 size={20} className="text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-emerald-400">Certificate Verified ✓</h2>
                    <p className="text-xs text-emerald-400/70">Authenticated on Hyperledger Besu blockchain</p>
                  </div>
                </div>

                {/* Certificate details */}
                <div className="p-6 space-y-4">
                  {/* Award banner */}
                  <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-5 flex items-center gap-4">
                    <div className="w-14 h-14 bg-amber-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Award size={26} className="text-amber-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-0.5">Course Completion Certificate</p>
                      <h3 className="text-lg font-bold text-white">{result.courseName}</h3>
                      <p className="text-sm text-slate-300 mt-0.5">Awarded to <span className="text-white font-semibold">{result.studentName}</span></p>
                    </div>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Building2, label: 'Issued By',      value: result.institution },
                      { icon: Calendar,  label: 'Issue Date',      value: result.issuedAt ? new Date(result.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—' },
                      { icon: Hash,      label: 'Certificate ID',  value: result.certificateId, mono: true },
                      { icon: Link2,     label: 'Blockchain TX',   value: result.txHash ? `${result.txHash.slice(0, 20)}...` : 'On-chain ✓', mono: true },
                    ].map((item, i) => (
                      <div key={i} className="bg-white/5 rounded-xl p-3">
                        <div className="flex items-center gap-1.5 text-slate-500 mb-1">
                          <item.icon size={11} />
                          <span className="text-xs uppercase tracking-wide">{item.label}</span>
                        </div>
                        <p className={`text-sm text-white ${item.mono ? 'font-mono text-xs' : 'font-medium'}`}>{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-2">
                    {result.downloadUrl && (
                      <a href={result.downloadUrl} target="_blank" rel="noopener noreferrer"
                        className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-sm">
                        <Download size={14} /> Download Certificate
                      </a>
                    )}
                    {result.ipfsHash && (
                      <a href={`${ipfsGateway}/${result.ipfsHash}`} target="_blank" rel="noopener noreferrer"
                        className="btn-secondary flex items-center gap-1.5 text-sm px-4">
                        <ExternalLink size={13} /> IPFS
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card overflow-hidden">
                <div className="bg-red-500/10 border-b border-red-500/20 px-6 py-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
                    <XCircle size={20} className="text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-red-400">Verification Failed</h2>
                    <p className="text-xs text-red-400/70">{result.reason || 'Certificate not found on blockchain'}</p>
                  </div>
                </div>
                <div className="p-6 text-center">
                  <p className="text-slate-400 text-sm">
                    The certificate <span className="text-white font-mono text-xs bg-white/10 px-2 py-0.5 rounded">{result.certificateId}</span> could not be verified.
                  </p>
                  <p className="text-slate-500 text-xs mt-2">
                    If you believe this is an error, contact MetaLearn support.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Info footer */}
        <div className="mt-12 max-w-2xl mx-auto">
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: Shield,       title: 'Blockchain Secured',  desc: 'Stored on Hyperledger Besu private network' },
              { icon: CheckCircle2, title: 'Tamper-proof',        desc: 'Immutable once issued — cannot be altered' },
              { icon: Award,        title: 'IPFS Stored',         desc: 'Certificate PDF pinned permanently on IPFS' },
            ].map((item, i) => (
              <div key={i} className="text-center p-4 glass-card">
                <item.icon size={20} className="mx-auto text-indigo-400 mb-2" />
                <p className="text-xs font-semibold text-white mb-1">{item.title}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
