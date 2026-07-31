'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi } from '@/lib/api';
import {
  Search, BookOpen, Clock, Shield, Star, Filter,
  ChevronRight, GraduationCap, Users
} from 'lucide-react';

const CATEGORIES = ['All', 'Blockchain', 'AI & ML', 'Web Dev', 'Finance', 'Data Science', 'Security', 'Cloud'];
const DIFFICULTIES= ['All', 'beginner', 'intermediate', 'advanced'];

export default function CourseCatalogPage() {
  const [courses, setCourses]         = useState<any[]>([]);
  const [filtered, setFiltered]       = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [category, setCategory]       = useState('All');
  const [difficulty, setDifficulty]   = useState('All');
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    Promise.all([
      coursesApi.list({ all: true }),
      coursesApi.myEnrollments().catch(() => ({ data: [] })),
    ]).then(([cr, er]) => {
      setCourses(cr.data || []);
      setFiltered(cr.data || []);
      const ids = new Set<string>((er.data || []).map((e: any) => e.courseId || e.id));
      setEnrolledIds(ids);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let r = courses;
    if (search)    r = r.filter(c => c.title.toLowerCase().includes(search.toLowerCase()) || c.description?.toLowerCase().includes(search.toLowerCase()));
    if (category !== 'All') r = r.filter(c => c.category === category);
    if (difficulty !== 'All') r = r.filter(c => c.difficulty === difficulty);
    setFiltered(r);
  }, [search, category, difficulty, courses]);

  const diffColor = (d: string) =>
    d === 'advanced' ? 'text-red-600 bg-red-50' :
    d === 'intermediate' ? 'text-amber-600 bg-amber-50' : 'text-green-600 bg-green-50';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 pt-24 pb-10 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-2">All Courses</h1>
          <p className="text-slate-400 mb-6">Earn blockchain-verified certificates as you complete each course module</p>

          {/* Search */}
          <div className="relative max-w-xl">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search courses..."
              className="w-full bg-white/10 border border-white/20 rounded-xl pl-11 pr-4 py-3 text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 backdrop-blur-sm"
            />
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-8">
          <div className="flex gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-500 self-center">Category:</span>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${category === c ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300'}`}>
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-500 self-center">Level:</span>
            {DIFFICULTIES.map(d => (
              <button key={d} onClick={() => setDifficulty(d)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium capitalize transition-colors ${difficulty === d ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300'}`}>
                {d}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-500 mb-6">
          Showing <strong>{filtered.length}</strong> course{filtered.length !== 1 ? 's' : ''}
        </p>

        {/* Course Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-slate-200 animate-pulse">
                <div className="h-44 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-full" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 text-lg">No courses found</p>
            <button onClick={() => { setSearch(''); setCategory('All'); setDifficulty('All'); }}
              className="mt-4 text-blue-600 hover:underline text-sm">Clear filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(course => (
              <Link key={course.id} href={`/courses/${course.id}`}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all group flex flex-col">
                {/* Thumbnail */}
                <div className="h-44 bg-gradient-to-br from-blue-600 to-indigo-700 relative overflow-hidden flex-shrink-0">
                  {course.thumbnailUrl ? (
                    <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <GraduationCap size={48} className="text-white/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <div className="absolute top-3 right-3">
                    {enrolledIds.has(course.id) && (
                      <span className="bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">Enrolled</span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-lg bg-white/90 capitalize ${diffColor(course.difficulty)}`}>
                      {course.difficulty ?? 'Beginner'}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-600 transition-colors line-clamp-2 mb-2">
                    {course.title}
                  </h3>
                  <p className="text-slate-500 text-sm line-clamp-2 mb-auto">{course.description}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><BookOpen size={11} /> 5 Modules</span>
                        <span className="flex items-center gap-1"><Clock size={11} /> {course.durationHours ?? 10}h</span>
                      </div>
                      <span className="text-xs font-bold text-blue-600 flex items-center gap-1">
                        <Shield size={10} /> Cert included
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
