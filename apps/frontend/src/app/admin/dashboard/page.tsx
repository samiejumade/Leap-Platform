'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { coursesApi, enrollmentsApi, certificatesApi } from '@/lib/api';
import { Users, BookOpen, Award, TrendingUp, Plus, Settings, Shield } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const [courses, setCourses]         = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    Promise.all([
      coursesApi.list({ all: true }),
      enrollmentsApi.myEnrollments(),
    ]).then(([c, e]) => {
      setCourses(c.data || []);
      setEnrollments(e.data || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const stats = [
    { label: 'Total Courses',    value: courses.length,      icon: BookOpen,    color: 'text-indigo-400',  bg: 'bg-indigo-500/10' },
    { label: 'Published',        value: courses.filter(c => c.isPublished).length, icon: Shield, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Total Enrollments', value: enrollments.length, icon: Users,       color: 'text-purple-400',  bg: 'bg-purple-500/10' },
    { label: 'Completions',       value: enrollments.filter(e => e.status === 'completed').length, icon: Award, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="section-title flex items-center gap-2"><Shield size={22} className="text-blue-600" /> Admin Dashboard</h1>
            <p className="text-slate-500 text-sm mt-1">Course management and platform analytics</p>
          </div>
          <Link href="/admin/courses" className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={15} /> New Course
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="metric-card">
              <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center mb-3`}>
                <stat.icon size={18} className={stat.color} />
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-0.5">
                {loading ? <div className="w-8 h-6 bg-slate-200 rounded animate-pulse" /> : stat.value}
              </div>
              <div className="text-xs text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Recent Courses Table */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Courses Overview</h2>
            <Link href="/admin/courses" className="text-sm text-blue-600 hover:text-blue-700">Manage all →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Course', 'Category', 'Status', 'Lessons', 'Actions'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-xs text-slate-500 uppercase tracking-wide font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({length:4}).map((_, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      {Array.from({length:5}).map((_, j) => (
                        <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : courses.slice(0, 8).map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 text-sm">{c.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{c.difficulty}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="badge badge-pending text-xs">{c.category || '—'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={c.isPublished ? 'badge-success badge' : 'badge badge-pending'}>
                        {c.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">{c.lessons?.length ?? 0}</td>
                    <td className="px-6 py-4">
                      <Link href={`/admin/courses`} className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1">
                        <Settings size={11} /> Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
