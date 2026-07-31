'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, modulesApi } from '@/lib/api';
import {
  Shield, Clock, BookOpen, Award, ChevronDown, ChevronUp,
  CheckCircle2, Play, FileText, HelpCircle, Lock, GraduationCap, Users
} from 'lucide-react';

const contentIcon = (type: string) => {
  if (type === 'video')   return <Play size={14} className="text-blue-500" />;
  if (type === 'quiz')    return <HelpCircle size={14} className="text-amber-500" />;
  if (type === 'ppt')     return <FileText size={14} className="text-red-500" />;
  return <FileText size={14} className="text-slate-500" />;
};

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();

  const [course,   setCourse]   = useState<any>(null);
  const [modules,  setModules]  = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled]   = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));
  }, []);

  useEffect(() => {
    if (!courseId) return;
    Promise.all([
      coursesApi.get(courseId as string),
      modulesApi.getByCourse(courseId as string).catch(() => ({ data: [] })),
      coursesApi.myEnrollments().catch(() => ({ data: [] })),
    ]).then(([cr, mr, er]) => {
      setCourse(cr.data);
      setModules(Array.isArray(mr.data) ? mr.data : []);
      const ids = new Set((er.data || []).map((e: any) => e.courseId || e.id));
      setEnrolled(ids.has(courseId) || ids.has(cr.data?.id));
      // Expand first module by default
      if (mr.data?.[0]) setExpanded(new Set([mr.data[0].id]));
    }).finally(() => setLoading(false));
  }, [courseId]);

  const toggleModule = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleEnroll = async () => {
    if (!user) { router.push('/login'); return; }
    setEnrolling(true);
    try {
      await coursesApi.enroll(courseId as string);
      setEnrolled(true);
    } catch (e: any) {
      if (e.response?.status === 409) setEnrolled(true); // already enrolled
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-5xl mx-auto pt-28 px-4">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-slate-200 rounded w-3/4" />
          <div className="h-5 bg-slate-100 rounded w-full" />
          <div className="h-5 bg-slate-100 rounded w-2/3" />
        </div>
      </div>
    </div>
  );

  if (!course) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-500">Course not found</p>
    </div>
  );

  const totalChapters  = modules.reduce((s, m) => s + (m.chapters?.length ?? 0), 0);
  const totalDuration  = modules.reduce((s, m) => s + (m.chapters?.reduce((cs: number, c: any) => cs + (c.durationMinutes ?? 0), 0) ?? 0), 0);
  const completedChapters = modules.reduce((s, m) => s + (m.chapters?.filter((c: any) => c.isCompleted).length ?? 0), 0);
  const overallPct = totalChapters ? Math.round((completedChapters / totalChapters) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Hero */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 pt-20">
        <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: course info */}
          <div className="lg:col-span-2">
            {course.category && (
              <span className="text-blue-400 text-sm font-semibold uppercase tracking-wider">{course.category}</span>
            )}
            <h1 className="text-3xl font-bold text-white mt-2 mb-4 leading-tight">{course.title}</h1>
            <p className="text-slate-300 text-base leading-relaxed mb-6">{course.description}</p>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
              <span className="flex items-center gap-1.5"><BookOpen size={15} /> {modules.length} modules · {totalChapters} chapters</span>
              <span className="flex items-center gap-1.5"><Clock size={15} /> {Math.round(totalDuration / 60)} hours</span>
              <span className="flex items-center gap-1.5 capitalize"><GraduationCap size={15} /> {course.difficulty ?? 'Beginner'}</span>
              <span className="flex items-center gap-1.5 text-amber-400 font-semibold"><Shield size={15} /> Blockchain Certificate</span>
            </div>

            {enrolled && overallPct > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between text-sm text-slate-300 mb-2">
                  <span>Your progress</span><span className="font-bold text-white">{overallPct}%</span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${overallPct}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Right: enroll card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl p-6 shadow-2xl sticky top-20">
              <div className="h-40 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl mb-5 flex items-center justify-center">
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover rounded-xl" />
                ) : (
                  <GraduationCap size={48} className="text-white/50" />
                )}
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mb-1">
                {course.price ? `₹${course.price}` : 'Free'}
              </p>
              {enrolled ? (
                <Link href={`/learn/${courseId}`}
                  className="block w-full text-center py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors mt-3">
                  Continue Learning →
                </Link>
              ) : (
                <button onClick={handleEnroll} disabled={enrolling}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors mt-3">
                  {enrolling ? 'Enrolling...' : 'Enroll Now — Free'}
                </button>
              )}
              <ul className="mt-5 space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500" /> {modules.length} structured modules</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500" /> Module completion certificates</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500" /> Blockchain-verified credential</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500" /> Lifetime access</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-10 lg:pr-[380px]">
        {/* What you'll learn */}
        {course.whatYouLearn?.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-8">
            <h2 className="text-lg font-bold text-slate-900 mb-4">What you'll learn</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {course.whatYouLearn.map((item: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 size={15} className="text-emerald-500 flex-shrink-0 mt-0.5" /> {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Curriculum */}
        <h2 className="text-xl font-bold text-slate-900 mb-4">Course Curriculum</h2>
        <p className="text-sm text-slate-500 mb-6">{modules.length} modules · {totalChapters} chapters · ~{Math.round(totalDuration / 60)} hours total</p>

        <div className="space-y-3">
          {modules.map((mod, mi) => (
            <div key={mod.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {/* Module Header */}
              <button onClick={() => toggleModule(mod.id)}
                className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-50 transition-colors">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                  mod.isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {mod.isCompleted ? <CheckCircle2 size={16} /> : mi + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 text-sm leading-snug">{mod.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {mod.chapters?.length ?? 0} chapters
                    {enrolled && mod.progressPct !== undefined && ` · ${mod.progressPct}% complete`}
                  </p>
                </div>
                {enrolled && mod.progressPct !== undefined && mod.progressPct > 0 && (
                  <div className="hidden sm:block w-20">
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${mod.progressPct}%` }} />
                    </div>
                  </div>
                )}
                {expanded.has(mod.id) ? <ChevronUp size={16} className="text-slate-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-slate-400 flex-shrink-0" />}
              </button>

              {/* Module Description */}
              {mod.description && expanded.has(mod.id) && (
                <div className="px-5 pb-3 text-sm text-slate-500">{mod.description}</div>
              )}

              {/* Chapters */}
              {expanded.has(mod.id) && mod.chapters?.map((ch: any) => (
                <div key={ch.id} className={`flex items-center gap-3 px-5 py-3 border-t border-slate-100 text-sm ${
                  ch.isCompleted ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                }`}>
                  <div className="flex-shrink-0">
                    {ch.isCompleted
                      ? <CheckCircle2 size={15} className="text-emerald-500" />
                      : contentIcon(ch.contentType)
                    }
                  </div>
                  <span className={`flex-1 ${ch.isCompleted ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                    {ch.title}
                  </span>
                  <span className="text-xs text-slate-400 capitalize">{ch.contentType}</span>
                  {ch.durationMinutes > 0 && (
                    <span className="text-xs text-slate-400">{ch.durationMinutes}m</span>
                  )}
                  {!enrolled && !ch.isFreePreview && (
                    <Lock size={12} className="text-slate-300" />
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
