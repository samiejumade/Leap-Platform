'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, modulesApi, certificatesApi } from '@/lib/api';
import {
  Users, BookOpen, Award, BarChart3, Shield, ChevronRight,
  TrendingUp, CheckCircle2, AlertCircle, RefreshCw, GraduationCap
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [courses, setCourses]         = useState<any[]>([]);
  const [certs, setCerts]             = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    Promise.all([
      coursesApi.list({ all: true }),
      certificatesApi.adminAll().catch(() => ({ data: [] })),
    ]).then(([cr, certsR]) => {
      setCourses(cr.data || []);
      setCerts(certsR.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const issuedCerts  = certs.filter(c => c.status === 'issued' && c.blockchainTxHash).length;
  const pendingCerts = certs.filter(c => c.status === 'failed' || (c.status === 'issued' && !c.blockchainTxHash)).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12">

        <div className="mt-6 mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-slate-500 text-sm mt-1">Leap Platform — Admin Control Center</p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/courses" className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-xl text-sm transition-colors">
              <BookOpen size={14} /> Manage Courses
            </Link>
            <Link href="/admin/certificates" className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition-colors">
              <Shield size={14} /> Certificates
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Courses',    val: loading ? '—' : courses.length,     icon: <BookOpen size={20} />,     color: 'bg-blue-600' },
            { label: 'Certs Issued',     val: loading ? '—' : issuedCerts,         icon: <Award size={20} />,        color: 'bg-emerald-500' },
            { label: 'Certs Pending',    val: loading ? '—' : pendingCerts,        icon: <AlertCircle size={20} />,  color: 'bg-amber-500' },
            { label: 'Total Certs',      val: loading ? '—' : certs.length,        icon: <Shield size={20} />,       color: 'bg-indigo-600' },
          ].map((s, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className={`w-10 h-10 rounded-xl ${s.color} text-white flex items-center justify-center mb-3`}>
                {s.icon}
              </div>
              <div className="text-2xl font-bold text-slate-900">{s.val}</div>
              <div className="text-sm text-slate-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Course list with analytics links */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Courses ({courses.length})</h2>
            <Link href="/admin/courses" className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1">
              Manage <ChevronRight size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : courses.length === 0 ? (
            <div className="text-center py-16">
              <BookOpen size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">No courses yet</p>
              <Link href="/admin/courses" className="mt-3 inline-block text-blue-600 text-sm font-medium hover:underline">Create first course</Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {courses.map(course => (
                <div key={course.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex-shrink-0 flex items-center justify-center">
                    <GraduationCap size={16} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm leading-snug truncate">{course.title}</p>
                    <p className="text-xs text-slate-500 capitalize">{course.category ?? 'General'} · {course.difficulty ?? 'Beginner'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${course.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {course.isPublished ? 'Published' : 'Draft'}
                    </span>
                    <Link href={`/admin/courses/${course.id}/build`}
                      className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors">
                      Edit
                    </Link>
                    <Link href={`/courses/${course.id}`}
                      className="text-xs px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors">
                      Preview
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Certificates */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent Certificates</h2>
            <Link href="/admin/certificates" className="text-blue-600 text-sm font-medium hover:underline flex items-center gap-1">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : certs.length === 0 ? (
            <div className="text-center py-12">
              <Award size={36} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 text-sm">No certificates yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {certs.slice(0, 5).map(cert => (
                <div key={cert.id} className="flex items-center gap-4 px-6 py-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cert.blockchainTxHash ? 'bg-emerald-400' : cert.status === 'failed' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  <p className="text-sm font-mono text-slate-700 flex-shrink-0">{cert.certificateId}</p>
                  <p className="text-sm text-slate-600 flex-1 truncate">{cert.student?.fullName ?? '—'} — {cert.course?.title ?? '—'}</p>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${cert.blockchainTxHash ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {cert.blockchainTxHash ? 'On-Chain' : cert.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
