'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi } from '@/lib/api';
import {
  GraduationCap, Shield, Award, ChevronRight, Star,
  Users, Clock, BookOpen, Zap, CheckCircle
} from 'lucide-react';

export default function LandingPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [stats, setStats]     = useState({ students: 0, courses: 0, certs: 0 });

  useEffect(() => {
    coursesApi.list({ all: true }).then(r => {
      setCourses((r.data || []).slice(0, 6));
      setStats(s => ({ ...s, courses: r.data?.length ?? 0, students: 1200, certs: 340 }));
    }).catch(() => {});
  }, []);

  const categories = [
    { name: 'Blockchain', icon: '🔗', color: 'bg-blue-100 text-blue-700' },
    { name: 'AI & ML',    icon: '🤖', color: 'bg-purple-100 text-purple-700' },
    { name: 'Web Dev',    icon: '💻', color: 'bg-green-100 text-green-700' },
    { name: 'Finance',    icon: '📈', color: 'bg-amber-100 text-amber-700' },
    { name: 'Data Science',icon: '📊', color: 'bg-pink-100 text-pink-700' },
    { name: 'Security',   icon: '🛡️', color: 'bg-red-100 text-red-700' },
  ];

  const features = [
    { icon: <Shield size={24} />, title: 'Blockchain Certificates', desc: 'Every certificate is permanently recorded on Hyperledger Besu blockchain — tamper-proof and instantly verifiable.' },
    { icon: <Zap size={24} />, title: 'Module-by-Module Learning', desc: 'Progress through 5 modules per course, earning a certificate after each milestone — just like Coursera Specializations.' },
    { icon: <CheckCircle size={24} />, title: 'Instant Verification', desc: 'Share your certificate ID with anyone. They can verify its authenticity in seconds at our public verification portal.' },
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 pt-28 pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-10" />
        <div className="absolute top-20 right-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-10 w-56 h-56 bg-indigo-500/20 rounded-full blur-3xl" />
        
        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 mb-6">
            <Shield size={14} className="text-amber-400" />
            <span className="text-sm text-white font-medium">Blockchain-Verified Certificates on Hyperledger Besu</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-extrabold text-white leading-tight mb-6">
            Learn. Complete.
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-amber-400">
              Earn Verifiable Proof.
            </span>
          </h1>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-10">
            Leap Platform delivers world-class courses with blockchain-backed certificates. 
            Every skill you master is permanently verified on the blockchain — share it, verify it, own it forever.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/courses" className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-lg transition-all shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-0.5">
              Browse Courses
            </Link>
            <Link href="/register" className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold rounded-xl text-lg backdrop-blur-sm transition-all">
              Join Free Today
            </Link>
          </div>

          {/* Stats */}
          <div className="flex justify-center gap-12 mt-14">
            {[
              { val: '1,200+', label: 'Students Enrolled' },
              { val: `${courses.length}+`,  label: 'Expert Courses' },
              { val: '340+',   label: 'Certs on Blockchain' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-extrabold text-white">{s.val}</div>
                <div className="text-sm text-slate-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-8">Explore by Category</h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {categories.map((cat, i) => (
              <Link key={i} href={`/courses?category=${cat.name}`}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl ${cat.color} hover:scale-105 transition-transform cursor-pointer`}>
                <span className="text-2xl">{cat.icon}</span>
                <span className="text-xs font-semibold text-center">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      {courses.length > 0 && (
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Featured Courses</h2>
              <Link href="/courses" className="text-blue-600 font-medium text-sm flex items-center gap-1 hover:gap-2 transition-all">
                View all <ChevronRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
          </div>
        </section>
      )}

      {/* Features */}
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-5xl mx-auto text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">Why Leap Platform?</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">The only learning platform where your achievements are permanently recorded on blockchain</p>
        </div>
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
              <div className="w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center mx-auto mb-4 text-blue-400">
                {f.icon}
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-blue-600">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Start Learning Today</h2>
          <p className="text-blue-100 mb-8">Join thousands of learners earning blockchain-verified certificates</p>
          <div className="flex gap-4 justify-center">
            <Link href="/register" className="px-8 py-3 bg-white text-blue-700 font-bold rounded-xl hover:bg-blue-50 transition-colors">
              Get Started Free
            </Link>
            <Link href="/courses" className="px-8 py-3 border-2 border-white/60 text-white font-semibold rounded-xl hover:bg-white/10 transition-colors">
              Browse Courses
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-10 px-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <GraduationCap size={20} className="text-blue-400" />
          <span className="font-bold text-white">Leap Platform</span>
        </div>
        <p className="text-slate-500 text-sm">Blockchain-Verified Learning Certificates powered by Hyperledger Besu</p>
        <div className="flex justify-center gap-6 mt-4">
          <Link href="/courses" className="text-slate-400 hover:text-white text-sm transition-colors">Courses</Link>
          <Link href="/verify" className="text-slate-400 hover:text-white text-sm transition-colors">Verify</Link>
          <Link href="/login" className="text-slate-400 hover:text-white text-sm transition-colors">Login</Link>
        </div>
      </footer>
    </div>
  );
}

function CourseCard({ course }: { course: any }) {
  const diffColor = course.difficulty === 'advanced' ? 'text-red-600 bg-red-50' :
    course.difficulty === 'intermediate' ? 'text-amber-600 bg-amber-50' : 'text-green-600 bg-green-50';

  return (
    <Link href={`/courses/${course.id}`} className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all group">
      <div className="h-40 bg-gradient-to-br from-blue-600 to-indigo-700 relative overflow-hidden">
        {course.thumbnailUrl && (
          <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-3 left-3">
          <span className={`text-xs font-semibold px-2 py-1 rounded-lg bg-white/90 ${diffColor}`}>
            {course.difficulty ?? 'Beginner'}
          </span>
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-600 transition-colors line-clamp-2 mb-2">
          {course.title}
        </h3>
        <p className="text-slate-500 text-sm line-clamp-2 mb-3">{course.description}</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><BookOpen size={12} /> 5 modules</span>
            <span className="flex items-center gap-1"><Clock size={12} /> {course.durationHours ?? 10}h</span>
          </div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg flex items-center gap-1">
            <Shield size={10} /> Blockchain Cert
          </span>
        </div>
      </div>
    </Link>
  );
}
