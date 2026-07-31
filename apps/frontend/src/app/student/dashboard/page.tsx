'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, modulesApi, certificatesApi } from '@/lib/api';
import {
  BookOpen, Award, Shield, ChevronRight, Clock, Play,
  CheckCircle2, TrendingUp, GraduationCap, Star
} from 'lucide-react';

function ProgressRing({ pct, size = 64, stroke = 6 }: { pct: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#2563eb" strokeWidth={stroke}
        strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.7s ease' }} />
    </svg>
  );
}

export default function StudentDashboard() {
  const [user, setUser] = useState<any>(null);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [certs, setCerts]             = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));
    Promise.all([
      coursesApi.myEnrollments().catch(() => ({ data: [] })),
      certificatesApi.my().catch(() => ({ data: [] })),
    ]).then(async ([er, cr]) => {
      const enrolls = er.data || [];
      // Fetch modules progress for each enrollment
      const withProgress = await Promise.all(enrolls.map(async (e: any) => {
        const courseId = e.courseId ?? e.course?.id ?? e.id;
        try {
          const mr = await modulesApi.getByCourse(courseId);
          const mods = mr.data || [];
          const totalCh  = mods.reduce((s: number, m: any) => s + (m.chapters?.length ?? 0), 0);
          const doneCh   = mods.reduce((s: number, m: any) => s + (m.chapters?.filter((c: any) => c.isCompleted).length ?? 0), 0);
          const pct = totalCh ? Math.round((doneCh / totalCh) * 100) : 0;
          return { ...e, course: e.course ?? { title: 'Course', id: courseId }, pct, totalCh, doneCh, modules: mods };
        } catch { return { ...e, pct: 0, totalCh: 0, doneCh: 0, modules: [] }; }
      }));
      setEnrollments(withProgress);
      setCerts(cr.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const inProgress = enrollments.filter(e => e.pct > 0 && e.pct < 100);
  const completed  = enrollments.filter(e => e.pct === 100);
  const notStarted = enrollments.filter(e => e.pct === 0);
  const overallPct = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + e.pct, 0) / enrollments.length)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12">

        {/* Welcome */}
        <div className="mt-6 mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {user?.fullName?.split(' ')[0] ?? 'Learner'}! 👋
            </h1>
            <p className="text-slate-500 text-sm mt-1">Keep up your learning streak</p>
          </div>
          <Link href="/courses" className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors">
            <BookOpen size={15} /> Browse Courses
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Enrolled',     val: enrollments.length, icon: <BookOpen size={18} />,     color: 'text-blue-600   bg-blue-50' },
            { label: 'In Progress',  val: inProgress.length,  icon: <TrendingUp size={18} />,   color: 'text-amber-600  bg-amber-50' },
            { label: 'Completed',    val: completed.length,   icon: <CheckCircle2 size={18} />, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Certificates', val: certs.length,       icon: <Award size={18} />,        color: 'text-indigo-600  bg-indigo-50' },
          ].map((s, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                {s.icon}
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{s.val}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3].map(i => <div key={i} className="h-48 bg-white rounded-2xl animate-pulse border border-slate-200" />)}
          </div>
        ) : enrollments.length === 0 ? (
          /* Empty state */
          <div className="bg-white border border-dashed border-slate-300 rounded-3xl py-20 text-center">
            <GraduationCap size={48} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-bold text-slate-700 mb-2">Start your learning journey</h2>
            <p className="text-slate-500 mb-6">Enroll in a course to earn blockchain-verified certificates</p>
            <Link href="/courses" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors">
              Browse Courses
            </Link>
          </div>
        ) : (
          <>
            {/* My Learning — In Progress */}
            {inProgress.length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Continue Learning</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {inProgress.map(e => <EnrollCard key={e.id ?? e.courseId} enrollment={e} />)}
                </div>
              </section>
            )}

            {/* Not started */}
            {notStarted.length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Start Learning</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {notStarted.map(e => <EnrollCard key={e.id ?? e.courseId} enrollment={e} />)}
                </div>
              </section>
            )}

            {/* Completed */}
            {completed.length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Completed ✅</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {completed.map(e => <EnrollCard key={e.id ?? e.courseId} enrollment={e} />)}
                </div>
              </section>
            )}
          </>
        )}

        {/* My Certificates */}
        {certs.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">My Certificates ({certs.length})</h2>
              <Link href="/student/certificates" className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1">
                View all <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {certs.slice(0, 3).map((cert: any) => (
                <div key={cert.id} className="bg-gradient-to-br from-indigo-900 to-blue-900 rounded-2xl p-5 text-white">
                  <div className="flex items-center gap-2 mb-3">
                    <Award size={18} className="text-amber-400" />
                    <span className="text-xs font-semibold text-blue-300 uppercase tracking-wider">Certificate</span>
                  </div>
                  <p className="font-bold text-base line-clamp-2 mb-1">{cert.course?.title ?? 'Course Certificate'}</p>
                  <p className="text-xs text-blue-300 font-mono mb-3">{cert.certificateId}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${cert.blockchainTxHash ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {cert.blockchainTxHash ? '⛓ On-Chain' : '⏳ Pending'}
                    </span>
                    <Link href={`/verify/${cert.certificateId}`}
                      className="text-xs text-blue-300 hover:text-white transition-colors flex items-center gap-1">
                      <Shield size={11} /> Verify
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function EnrollCard({ enrollment: e }: { enrollment: any }) {
  const courseId = e.courseId ?? e.course?.id ?? e.id;
  const title    = e.course?.title ?? 'Untitled Course';
  const pct      = e.pct ?? 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
      <div className="p-5 flex-1 flex items-start gap-4">
        <div className="relative flex-shrink-0">
          <ProgressRing pct={pct} size={60} stroke={5} />
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-700" style={{ transform: 'rotate(90deg) translateX(-50%)', transformOrigin: 'left center', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="rotate-90 text-[10px] font-bold text-slate-700">{pct}%</span>
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-2 mb-1">{title}</h3>
          <p className="text-xs text-slate-500">{e.doneCh ?? 0} / {e.totalCh ?? 0} chapters</p>
        </div>
      </div>
      <div className="px-5 pb-5">
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <Link href={pct === 0 ? `/courses/${courseId}` : `/learn/${courseId}`}
          className="block w-full text-center py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors">
          {pct === 100 ? 'Review' : pct === 0 ? 'Start Learning' : 'Continue'} <ChevronRight size={14} className="inline" />
        </Link>
      </div>
    </div>
  );
}
