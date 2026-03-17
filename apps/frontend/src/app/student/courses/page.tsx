'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, enrollmentsApi } from '@/lib/api';
import { BookOpen, Clock, Star, Search, Filter, CheckCircle2 } from 'lucide-react';

export default function StudentCoursesPage() {
  const [courses, setCourses]         = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [search, setSearch]           = useState('');
  const [loading, setLoading]         = useState(true);
  const [enrolling, setEnrolling]     = useState<string | null>(null);

  useEffect(() => {
    Promise.all([coursesApi.list(), enrollmentsApi.myEnrollments()])
      .then(([c, e]) => { setCourses(c.data || []); setEnrollments(e.data || []); })
      .catch(console.error).finally(() => setLoading(false));
  }, []);

  const enrolledIds = new Set(enrollments.map((e: any) => e.courseId));

  const filtered = courses.filter((c: any) =>
    c.title?.toLowerCase().includes(search.toLowerCase()) ||
    c.category?.toLowerCase().includes(search.toLowerCase()),
  );

  const handleEnroll = async (courseId: string) => {
    setEnrolling(courseId);
    try {
      await coursesApi.enroll(courseId);
      const e = await enrollmentsApi.myEnrollments();
      setEnrollments(e.data || []);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrolling(null);
    }
  };

  const difficultyColor: Record<string, string> = {
    beginner: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    intermediate: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    advanced: 'text-red-400 bg-red-500/10 border-red-500/20',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="section-title">Browse Courses</h1>
            <p className="text-slate-500 text-sm mt-1">Earn blockchain-verified certificates on completion</p>
          </div>
          <span className="badge badge-success">{courses.length} courses available</span>
        </div>

        {/* Search */}
        <div className="glass-card p-2 flex gap-2 mb-8 max-w-xl">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input id="course-search" type="text" placeholder="Search courses or categories..."
              className="w-full bg-transparent text-slate-900 placeholder:text-slate-400 pl-9 pr-3 py-2.5 text-sm focus:outline-none"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn-secondary text-sm py-2 px-4 flex items-center gap-1.5">
            <Filter size={14} /> Filter
          </button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => <div key={i} className="glass-card p-6 h-56 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((course: any) => {
              const isEnrolled = enrolledIds.has(course.id);
              return (
                <div key={course.id} className="glass-card p-6 flex flex-col hover:bg-white/8 transition-all duration-200 group relative">
                  {/* Category badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="badge badge-pending text-xs">{course.category || 'General'}</span>
                    <span className={`badge border text-xs ${difficultyColor[course.difficulty] || difficultyColor.beginner}`}>
                      {course.difficulty || 'beginner'}
                    </span>
                  </div>

                  {/* Course icon */}
                  <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
                    <BookOpen size={20} className="text-indigo-400" />
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mb-2 leading-snug group-hover:text-blue-600 transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-slate-400 text-sm mb-4 flex-1 line-clamp-2">
                    {course.description || 'Learn and get certified on this topic.'}
                  </p>

                  <div className="flex items-center gap-3 mb-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock size={11} /> {course.durationHours || '?'}h</span>
                    <span className="flex items-center gap-1"><BookOpen size={11} /> {course.lessons?.length ?? '?'} lessons</span>
                    <span className="flex items-center gap-1"><Star size={11} className="text-amber-400" /> 4.8</span>
                  </div>

                  {isEnrolled ? (
                    <Link href={`/student/courses/${course.id}`}
                      className="btn-primary w-full text-sm py-2 flex items-center justify-center gap-1.5">
                      <CheckCircle2 size={14}/> Continue Learning
                    </Link>
                  ) : (
                    <button id={`enroll-${course.id}`}
                      onClick={() => handleEnroll(course.id)}
                      disabled={enrolling === course.id}
                      className="btn-primary w-full text-sm py-2">
                      {enrolling === course.id ? 'Enrolling...' : 'Enroll Free'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <BookOpen size={48} className="mx-auto text-slate-700 mb-4" />
            <p className="text-white text-lg font-medium">No courses found</p>
            <p className="text-slate-400 text-sm mt-1">Try a different search term</p>
          </div>
        )}
      </main>
    </div>
  );
}
