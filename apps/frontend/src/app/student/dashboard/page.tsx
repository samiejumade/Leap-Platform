'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { enrollmentsApi, certificatesApi } from '@/lib/api';
import { BookOpen, Award, TrendingUp, CheckCircle2, ChevronRight, Shield } from 'lucide-react';
import Link from 'next/link';

export default function StudentDashboard() {
  const [user, setUser]               = useState<any>(null);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));

    Promise.all([
      enrollmentsApi.myEnrollments(),
      certificatesApi.my(),
    ]).then(([e, c]) => {
      setEnrollments(Array.isArray(e.data) ? e.data : []);
      setCertificates(Array.isArray(c.data) ? c.data : []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const enrolled   = enrollments.length;
  const inProgress = enrollments.filter(e => e.status === 'active').length;
  const completed  = enrollments.filter(e => e.status === 'completed').length;
  const certsEarned = certificates.filter(c => c.status === 'issued').length;

  const stats = [
    { label: 'Enrolled Courses',   value: enrolled,   icon: BookOpen,     iconColor: '#818cf8', iconBg: '#eef2ff' },
    { label: 'Certificates Earned', value: certsEarned, icon: Award,       iconColor: '#f59e0b', iconBg: '#fff7ed' },
    { label: 'In Progress',         value: inProgress,  icon: TrendingUp,  iconColor: '#10b981', iconBg: '#ecfdf5' },
    { label: 'Completed',           value: completed,   icon: CheckCircle2, iconColor: '#8b5cf6', iconBg: '#f5f3ff' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back, <span className="text-indigo-600">{user?.fullName?.split(' ')[0] ?? 'Student'} 👋</span>
          </h1>
          <p className="text-slate-500 mt-1">Continue your learning journey and earn blockchain-verified certificates.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((s, i) => (
            <div key={i} className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: s.iconBg }}>
                  <s.icon size={20} style={{ color: s.iconColor }} />
                </div>
              </div>
              <div className="text-3xl font-bold text-slate-900 mb-1">
                {loading ? (
                  <div className="w-10 h-8 bg-slate-100 rounded animate-pulse" />
                ) : s.value}
              </div>
              <div className="text-sm text-slate-500 font-medium">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* My Courses */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-slate-900">My Courses</h2>
              <Link href="/student/courses" className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium">
                View all <ChevronRight size={12} />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
            ) : enrollments.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen size={32} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 text-sm">No courses yet</p>
                <Link href="/student/courses" className="btn-primary mt-3 inline-flex text-sm py-2 px-4">Browse Courses</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {enrollments.slice(0, 5).map((e: any) => (
                  <Link key={e.id} href={`/student/courses/${e.courseId}`}
                    className="flex items-center gap-3 p-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors block">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <BookOpen size={16} className="text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{e.course?.title ?? 'Course'}</p>
                      <p className="text-xs text-slate-500">{e.course?.category ?? ''}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      e.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {e.status === 'completed' ? 'Completed' : 'Active'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Certificates */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-slate-900">My Certificates</h2>
              <Link href="/student/certificates" className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium">
                View all <ChevronRight size={12} />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
            ) : certificates.filter(c => c.status === 'issued').length === 0 ? (
              <div className="text-center py-8">
                <Award size={32} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 text-sm">Complete a course to earn your first certificate</p>
              </div>
            ) : (
              <div className="space-y-3">
                {certificates.filter(c => c.status === 'issued').slice(0, 4).map((c: any) => (
                  <div key={c.id} className="flex items-center gap-3 p-3 bg-amber-50 hover:bg-amber-100 rounded-xl transition-colors">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Award size={16} className="text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.course?.title ?? 'Certificate'}</p>
                      <p className="text-xs text-slate-500 font-mono">{c.certificateId}</p>
                    </div>
                    <Link href={`/verify/${c.certificateId}`}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold px-2 py-1 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center gap-1 transition-colors">
                      <Shield size={11} /> Verify
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
