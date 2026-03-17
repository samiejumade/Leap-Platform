'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, progressApi, certificatesApi } from '@/lib/api';
import {
  BookOpen, CheckCircle2, Circle, Clock, Award, ChevronLeft,
  Loader2, Play, FileText, Shield, AlertCircle,
} from 'lucide-react';

export default function CourseLessonPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params?.courseId as string;

  const [course, setCourse]         = useState<any>(null);
  const [lessons, setLessons]       = useState<any[]>([]);
  const [progress, setProgress]     = useState<any[]>([]);
  const [exam, setExam]             = useState<any>(null);
  const [certificate, setCertificate] = useState<any>(null);
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [completing, setCompleting] = useState(false);
  const [examState, setExamState]   = useState<'hidden' | 'taking' | 'submitting' | 'done'>('hidden');
  const [answers, setAnswers]       = useState<Record<string, string>>({});
  const [examResult, setExamResult] = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  const loadData = useCallback(async () => {
    if (!courseId) return;
    try {
      const [courseRes, lessonsRes, progressRes] = await Promise.all([
        coursesApi.get(courseId),
        coursesApi.getLessons(courseId),
        progressApi.getCourseProgress(courseId),
      ]);
      const courseData  = courseRes.data;
      const lessonData  = Array.isArray(lessonsRes.data) ? lessonsRes.data : [];
      const progressData = Array.isArray(progressRes.data) ? progressRes.data : [];

      setCourse(courseData);
      setLessons(lessonData);
      setProgress(progressData);
      if (lessonData.length > 0 && !activeLesson) {
        setActiveLesson(lessonData[0]);
      }

      // Try to load exam
      try {
        const examRes = await coursesApi.getExam(courseId);
        if (examRes.data) setExam(examRes.data);
      } catch (_) { /* no exam yet */ }

      // Check if student has a certificate
      try {
        const certRes = await certificatesApi.my();
        const certs = Array.isArray(certRes.data) ? certRes.data : [];
        const match = certs.find((c: any) => c.courseId === courseId);
        if (match) setCertificate(match);
      } catch (_) {}
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load course');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => { loadData(); }, [loadData]);

  const completedIds = new Set(progress.filter((p: any) => p.isCompleted).map((p: any) => p.lessonId));
  const completedCount = completedIds.size;
  const totalLessons   = lessons.length;
  const progressPct    = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const allDone        = totalLessons > 0 && completedCount === totalLessons;

  const handleCompleteLesson = async () => {
    if (!activeLesson || completedIds.has(activeLesson.id)) return;
    setCompleting(true);
    try {
      await progressApi.complete(activeLesson.id, 60);
      await loadData();
      // Auto-select next incomplete lesson
      const next = lessons.find((l: any) => !completedIds.has(l.id) && l.id !== activeLesson.id);
      if (next) setActiveLesson(next);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to mark complete');
    } finally {
      setCompleting(false);
    }
  };

  const handleSubmitExam = async () => {
    setExamState('submitting');
    try {
      const res = await coursesApi.submitExam(courseId, answers);
      setExamResult(res.data);
      setExamState('done');
      // Reload to pick up new certificate
      setTimeout(() => loadData(), 3000);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Exam submission failed');
      setExamState('taking');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
        <Navbar />
        <Loader2 size={40} className="text-indigo-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
        <Navbar />
        <AlertCircle size={48} className="text-red-400" />
        <p className="text-white text-lg">{error}</p>
        <Link href="/student/courses" className="btn-primary">Back to Courses</Link>
      </div>
    );
  }

  const isCurrentDone = activeLesson && completedIds.has(activeLesson.id);

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-400 mb-6">
          <Link href="/student/courses" className="hover:text-white flex items-center gap-1">
            <ChevronLeft size={14} /> Courses
          </Link>
          <span>/</span>
          <span className="text-white">{course?.title}</span>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* LEFT: Lesson sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Progress Card */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Your Progress</h3>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">{completedCount} / {totalLessons} lessons</span>
                <span className="text-xs font-bold text-indigo-400">{progressPct}%</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Lesson List */}
            <div className="glass-card overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <BookOpen size={14} className="text-indigo-400" /> Lessons
                </h3>
              </div>
              <div className="divide-y divide-white/5">
                {lessons.map((lesson: any, idx: number) => {
                  const done = completedIds.has(lesson.id);
                  const active = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => { setActiveLesson(lesson); setExamState('hidden'); }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors
                        ${active ? 'bg-indigo-600/20 border-l-2 border-indigo-500' : 'hover:bg-white/5'}`}
                    >
                      {done
                        ? <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                        : <Circle size={16} className="text-slate-500 flex-shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium truncate ${active ? 'text-white' : 'text-slate-300'}`}>
                          {idx + 1}. {lesson.title}
                        </p>
                        {lesson.durationMinutes && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock size={10} /> {lesson.durationMinutes}m
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Certificate status */}
            {certificate && (
              <div className="glass-card p-4 border border-amber-500/20 bg-amber-500/5">
                <div className="flex items-center gap-2 mb-2">
                  <Award size={16} className="text-amber-400" />
                  <span className="text-sm font-semibold text-amber-400">Certificate Earned!</span>
                </div>
                <p className="text-xs text-slate-400 mb-3 font-mono">{certificate.certificateId}</p>
                <Link href={`/verify/${certificate.certificateId}`} className="btn-primary w-full flex items-center justify-center gap-1.5 text-xs py-2">
                  <Shield size={12} /> Verify on Blockchain
                </Link>
              </div>
            )}
          </div>

          {/* RIGHT: Lesson content */}
          <div className="lg:col-span-2">
            {examState === 'taking' || examState === 'submitting' || examState === 'done' ? (
              /* EXAM VIEW */
              <div className="glass-card p-6">
                {examState === 'done' ? (
                  <div className="text-center py-8">
                    {examResult?.passed ? (
                      <>
                        <div className="w-20 h-20 bg-emerald-500/15 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Award size={36} className="text-amber-400" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Congratulations! 🎉</h2>
                        <p className="text-emerald-400 text-lg font-semibold mb-1">You Passed!</p>
                        <p className="text-slate-400 text-sm mb-4">Score: {examResult.score}%</p>
                        <p className="text-slate-300 text-sm">Your blockchain certificate is being generated. Check your certificates page in a few moments.</p>
                        <Link href="/student/certificates" className="btn-primary mt-6 inline-flex items-center gap-2">
                          <Award size={15} /> View My Certificates
                        </Link>
                      </>
                    ) : (
                      <>
                        <div className="w-20 h-20 bg-red-500/15 rounded-full flex items-center justify-center mx-auto mb-4">
                          <AlertCircle size={36} className="text-red-400" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-2">Not Passed</h2>
                        <p className="text-slate-400 text-sm mb-1">Score: {examResult?.score}%</p>
                        <p className="text-slate-400 text-sm mb-6">You need {exam?.passingScore ?? 70}% to pass. Review the lessons and try again.</p>
                        <button onClick={() => { setExamState('taking'); setAnswers({}); setExamResult(null); }}
                          className="btn-primary">Try Again</button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <FileText size={20} className="text-indigo-400" /> Final Exam
                      </h2>
                      <span className="badge badge-pending text-xs">Passing: {exam?.passingScore ?? 70}%</span>
                    </div>
                    <div className="space-y-6">
                      {exam?.questions?.map((q: any, qi: number) => (
                        <div key={q.id} className="bg-white/5 rounded-xl p-4">
                          <p className="text-sm font-medium text-white mb-3">{qi + 1}. {q.questionText}</p>
                          <div className="space-y-2">
                            {q.options?.map((opt: string, oi: number) => (
                              <label key={oi} className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors
                                ${answers[q.id] === opt ? 'bg-indigo-600/30 border border-indigo-500/50' : 'bg-white/5 hover:bg-white/10'}`}>
                                <input type="radio" name={`q-${q.id}`} value={opt}
                                  checked={answers[q.id] === opt}
                                  onChange={() => setAnswers(p => ({ ...p, [q.id]: opt }))}
                                  className="accent-indigo-500" />
                                <span className="text-sm text-slate-200">{opt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between mt-6">
                      <button onClick={() => setExamState('hidden')} className="btn-secondary text-sm">← Back to Lessons</button>
                      <button onClick={handleSubmitExam}
                        disabled={examState === 'submitting' || Object.keys(answers).length < (exam?.questions?.length ?? 0)}
                        className="btn-primary flex items-center gap-2 text-sm">
                        {examState === 'submitting' ? <><Loader2 size={14} className="animate-spin" /> Submitting...</> : 'Submit Exam →'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : activeLesson ? (
              /* LESSON VIEW */
              <div className="glass-card p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <p className="text-xs text-indigo-400 uppercase tracking-wide mb-1">Lesson {lessons.findIndex((l: any) => l.id === activeLesson.id) + 1} of {totalLessons}</p>
                    <h2 className="text-2xl font-bold text-white">{activeLesson.title}</h2>
                  </div>
                  {isCurrentDone && (
                    <span className="flex items-center gap-1.5 text-emerald-400 text-sm font-medium bg-emerald-500/10 px-3 py-1.5 rounded-full">
                      <CheckCircle2 size={14} /> Completed
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="min-h-48 bg-white/5 rounded-xl p-5 mb-6">
                  {activeLesson.contentUrl ? (
                    activeLesson.contentType === 'video' ? (
                      <div className="aspect-video bg-black rounded-lg overflow-hidden">
                        <iframe src={activeLesson.contentUrl} className="w-full h-full" allowFullScreen />
                      </div>
                    ) : (
                      <div>
                        <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{activeLesson.content || 'No content provided.'}</p>
                        <a href={activeLesson.contentUrl} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 mt-4 text-indigo-400 hover:text-indigo-300 text-sm">
                          <Play size={14} /> Open Resource ↗
                        </a>
                      </div>
                    )
                  ) : (
                    <p className="text-slate-400 text-sm leading-relaxed">{activeLesson.content || 'Read through this lesson material and click "Mark as Complete" when done.'}</p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    {lessons.findIndex((l: any) => l.id === activeLesson.id) > 0 && (
                      <button
                        onClick={() => setActiveLesson(lessons[lessons.findIndex((l: any) => l.id === activeLesson.id) - 1])}
                        className="btn-secondary text-sm">
                        ← Previous
                      </button>
                    )}
                    {lessons.findIndex((l: any) => l.id === activeLesson.id) < totalLessons - 1 && (
                      <button
                        onClick={() => setActiveLesson(lessons[lessons.findIndex((l: any) => l.id === activeLesson.id) + 1])}
                        className="btn-secondary text-sm">
                        Next →
                      </button>
                    )}
                  </div>
                  {isCurrentDone ? (
                    allDone && exam ? (
                      <button onClick={() => { setExamState('taking'); setAnswers({}); }}
                        className="btn-primary flex items-center gap-2 text-sm">
                        <FileText size={14} /> Take Final Exam
                      </button>
                    ) : null
                  ) : (
                    <button onClick={handleCompleteLesson} disabled={completing}
                      className="btn-primary flex items-center gap-2 text-sm">
                      {completing
                        ? <><Loader2 size={14} className="animate-spin" /> Saving...</>
                        : <><CheckCircle2 size={14} /> Mark as Complete</>}
                    </button>
                  )}
                </div>

                {allDone && exam && !certificate && (
                  <div className="mt-5 p-4 bg-indigo-600/10 border border-indigo-500/30 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-indigo-300">All lessons completed! 🎉</p>
                      <p className="text-xs text-slate-400 mt-0.5">Take the final exam to earn your blockchain certificate.</p>
                    </div>
                    <button onClick={() => { setExamState('taking'); setAnswers({}); }}
                      className="btn-primary flex items-center gap-2 text-sm ml-4 flex-shrink-0">
                      <FileText size={14} /> Start Exam
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <BookOpen size={40} className="mx-auto text-slate-600 mb-3" />
                <p className="text-slate-400">Select a lesson from the left to begin.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
