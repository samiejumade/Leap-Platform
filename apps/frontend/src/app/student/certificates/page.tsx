'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { certificatesApi } from '@/lib/api';
import { Award, ExternalLink, Download, Shield, CheckCircle2, XCircle } from 'lucide-react';

export default function StudentCertificatesPage() {
  const [certs, setCerts]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    certificatesApi.my()
      .then(r => setCerts(r.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const ipfsGateway = process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://gateway.pinata.cloud/ipfs';

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="section-title">My Certificates</h1>
          <p className="text-slate-400 text-sm mt-1">
            All certificates are tamper-proof and permanently stored on Hyperledger Besu blockchain.
          </p>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-5">
            {[1,2,3].map(i => <div key={i} className="glass-card p-6 h-48 animate-pulse" />)}
          </div>
        ) : certs.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-5">
              <Award size={36} className="text-amber-400" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">No certificates yet</h2>
            <p className="text-slate-400 text-sm mb-6">Complete a course to earn your first blockchain certificate.</p>
            <Link href="/student/courses" className="btn-primary inline-flex">Browse Courses</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {certs.map((cert: any) => (
              <div key={cert.id}
                className="glass-card p-6 relative overflow-hidden hover:bg-white/8 transition-all duration-200 group">
                {/* Background gradient accent */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full -translate-y-8 translate-x-8 group-hover:bg-amber-500/10 transition-colors" />

                <div className="flex items-start gap-4 mb-5">
                  <div className="w-12 h-12 bg-amber-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Award size={22} className="text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-white text-base leading-snug mb-1">
                      {cert.course?.title ?? 'Course Certificate'}
                    </h3>
                    <p className="text-xs text-slate-400">{cert.institutionName}</p>
                  </div>
                  <span className="badge badge-success text-xs flex-shrink-0">
                    <CheckCircle2 size={10} /> Verified
                  </span>
                </div>

                {/* Certificate ID */}
                <div className="bg-white/5 rounded-xl p-3 mb-4 border border-white/5">
                  <div className="text-xs text-slate-500 mb-0.5">Certificate ID</div>
                  <div className="font-mono text-sm text-white font-medium">{cert.certificateId}</div>
                </div>

                {/* Meta */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mb-0.5"><Shield size={10} /> Issued On</div>
                    <div className="text-sm text-slate-200">
                      {cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">Blockchain TX</div>
                    <div className="text-xs text-slate-400 font-mono truncate">
                      {cert.blockchainTxHash ? `${cert.blockchainTxHash.slice(0, 14)}...` : 'Pending'}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Link href={`/verify/${cert.certificateId}`}
                    className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-sm py-2">
                    <Shield size={14} /> Verify
                  </Link>
                  {cert.ipfsHash && (
                    <a href={`${ipfsGateway}/${cert.ipfsHash}`} target="_blank" rel="noopener noreferrer"
                      className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-sm py-2">
                      <Download size={14} /> Download PDF
                    </a>
                  )}
                  <a href={`/verify/${cert.certificateId}`}
                    className="p-2 glass-card hover:bg-white/10 rounded-xl transition-colors flex items-center justify-center"
                    title="Share">
                    <ExternalLink size={14} className="text-slate-400" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
