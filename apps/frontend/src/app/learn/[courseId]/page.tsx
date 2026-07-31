'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { coursesApi, modulesApi } from '@/lib/api';
import {
  CheckCircle2, ChevronDown, ChevronUp, Play, FileText, HelpCircle,
  ChevronLeft, ChevronRight, Menu, X, Award, AlertCircle, Shield
} from 'lucide-react';

type Chapter = {
  id: string; title: string; contentType: string;
  videoUrl?: string; articleContent?: string; pptUrl?: string;
  quizQuestions?: { question: string; options: string[]; correct?: string; explanation?: string }[];
  isCompleted?: boolean; durationMinutes?: number; quizScore?: number; quizPassed?: boolean;
};
type Module  = {
  id: string; title: string; orderIndex: number;
  chapters: Chapter[]; progressPct?: number; isCompleted?: boolean;
};

export default function LearnPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();

  const [course,  setCourse]   = useState<any>(null);
  const [modules, setModules]  = useState<Module[]>([]);
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expanded, setExpanded]       = useState<Set<string>>(new Set());
  const [loading, setLoading]         = useState(true);
  const [completing, setCompleting]   = useState(false);
  const [moduleSuccess, setModuleSuccess] = useState('');

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<string[]>([]);
  const [quizResult,  setQuizResult]  = useState<any>(null);
  const [submitting,  setSubmitting]  = useState(false);

  useEffect(() => {
    loadAll();
  }, [courseId]);

  const loadAll = async () => {
    try {
      const [cr, mr] = await Promise.all([
        coursesApi.get(courseId as string),
        modulesApi.getByCourse(courseId as string),
      ]);
      setCourse(cr.data);
      const mods: Module[] = mr.data || [];
      setModules(mods);
      // Expand all by default; go to first incomplete chapter
      setExpanded(new Set(mods.map(m => m.id)));
      const firstIncomplete = mods.flatMap(m => m.chapters).find(c => !c.isCompleted);
      const first = firstIncomplete ?? mods[0]?.chapters?.[0];
      if (first) setActiveChapter(first);
    } catch {
      router.push('/courses');
    } finally {
      setLoading(false);
    }
  };

  const allChapters = modules.flatMap(m => m.chapters);
  const currentIdx  = allChapters.findIndex(c => c.id === activeChapter?.id);
  const prevChapter = currentIdx > 0 ? allChapters[currentIdx - 1] : null;
  const nextChapter = currentIdx < allChapters.length - 1 ? allChapters[currentIdx + 1] : null;

  const completedCount = allChapters.filter(c => c.isCompleted).length;
  const totalCount     = allChapters.length;
  const overallPct     = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleCompleteChapter = async () => {
    if (!activeChapter || activeChapter.isCompleted || completing) return;
    setCompleting(true);
    try {
      await modulesApi.completeChapter(activeChapter.id);
      await loadAll();
      setQuizResult(null);
      setQuizAnswers([]);
    } finally {
      setCompleting(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeChapter?.quizQuestions?.length) return;
    setSubmitting(true);
    try {
      const res = await modulesApi.submitQuiz(activeChapter.id, quizAnswers);
      setQuizResult(res.data);
      if (res.data.passed) {
        await loadAll();
        setModuleSuccess(res.data.passed ? 'Module quiz passed! 🎉' : '');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <Navbar />

      {/* Progress bar — top */}
      <div className="fixed top-14 left-0 right-0 z-40 h-1 bg-slate-700">
        <div className="h-full bg-emerald-400 transition-all duration-500" style={{ width: `${overallPct}%` }} />
      </div>

      <div className="flex flex-1 pt-14 overflow-hidden h-[calc(100vh-3.5rem)]">

        {/* ── Sidebar ──────────────────────────────────────────────────── */}
        <aside className={`flex-shrink-0 bg-white border-r border-slate-200 overflow-y-auto transition-all duration-300 ${sidebarOpen ? 'w-80' : 'w-0 overflow-hidden'}`}>
          {sidebarOpen && (
            <>
              <div className="p-4 border-b border-slate-200 sticky top-0 bg-white z-10">
                <Link href={`/courses/${courseId}`} className="text-xs text-blue-600 hover:underline">← Back to course</Link>
                <h2 className="font-bold text-slate-900 text-sm mt-1 line-clamp-2">{course?.title}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${overallPct}%` }} />
                  </div>
                  <span className="text-xs text-slate-600 font-semibold">{overallPct}%</span>
                </div>
              </div>

              {/* Module list */}
              <div className="p-2">
                {modules.map((mod) => (
                  <div key={mod.id} className="mb-1">
                    {/* Module header */}
                    <button
                      onClick={() => setExpanded(p => { const n = new Set(p); n.has(mod.id) ? n.delete(mod.id) : n.add(mod.id); return n; })}
                      className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50 rounded-lg">
                      <div className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${mod.isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {mod.isCompleted ? '✓' : mod.orderIndex}
                      </div>
                      <p className="flex-1 text-xs font-semibold text-slate-800 leading-snug line-clamp-2">{mod.title}</p>
                      {expanded.has(mod.id) ? <ChevronUp size={12} className="text-slate-400" /> : <ChevronDown size={12} className="text-slate-400" />}
                    </button>

                    {/* Progress bar for module */}
                    {expanded.has(mod.id) && (
                      <div className="px-3 pb-1">
                        <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-300 rounded-full" style={{ width: `${mod.progressPct ?? 0}%` }} />
                        </div>
                      </div>
                    )}

                    {/* Chapter list */}
                    {expanded.has(mod.id) && mod.chapters.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => { setActiveChapter(ch); setQuizResult(null); setQuizAnswers([]); }}
                        className={`w-full flex items-start gap-2.5 px-3 py-2 text-left rounded-lg text-xs transition-colors ml-1 ${
                          activeChapter?.id === ch.id ? 'bg-blue-50 border-l-2 border-blue-500' : 'hover:bg-slate-50'
                        }`}>
                        <div className="flex-shrink-0 mt-0.5">
                          {ch.isCompleted
                            ? <CheckCircle2 size={13} className="text-emerald-500" />
                            : ch.contentType === 'video'   ? <Play size={12} className="text-blue-400" />
                            : ch.contentType === 'quiz'    ? <HelpCircle size={12} className="text-amber-400" />
                            : <FileText size={12} className="text-slate-400" />
                          }
                        </div>
                        <span className={`flex-1 leading-snug ${ch.isCompleted ? 'text-slate-400' : activeChapter?.id === ch.id ? 'text-blue-700 font-semibold' : 'text-slate-700'}`}>
                          {ch.title}
                        </span>
                        {ch.durationMinutes && ch.durationMinutes > 0 && (
                          <span className="text-slate-300 flex-shrink-0">{ch.durationMinutes}m</span>
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
        </aside>

        {/* ── Main content ─────────────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto bg-slate-900">
          {/* Toggle sidebar button */}
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            className="fixed left-0 top-1/2 -translate-y-1/2 z-50 bg-white border border-slate-200 rounded-r-lg p-1.5 shadow-md text-slate-600 hover:text-blue-600 transition-colors">
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>

          {activeChapter ? (
            <div className="max-w-4xl mx-auto px-6 py-8">
              {/* Chapter header */}
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <p className="text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1 capitalize">{activeChapter.contentType}</p>
                  <h1 className="text-2xl font-bold text-white">{activeChapter.title}</h1>
                </div>
                {activeChapter.isCompleted && (
                  <span className="flex items-center gap-1 text-emerald-400 text-sm font-semibold bg-emerald-400/10 px-3 py-1.5 rounded-full flex-shrink-0">
                    <CheckCircle2 size={14} /> Completed
                  </span>
                )}
              </div>

              {/* VIDEO */}
              {activeChapter.contentType === 'video' && activeChapter.videoUrl && (
                <div className="bg-black rounded-2xl overflow-hidden mb-6 aspect-video">
                  {activeChapter.videoUrl.includes('youtube.com/embed') ? (
                    <iframe src={activeChapter.videoUrl} className="w-full h-full" allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
                  ) : (
                    <video src={activeChapter.videoUrl} controls className="w-full h-full" />
                  )}
                </div>
              )}

              {/* ARTICLE */}
              {activeChapter.contentType === 'article' && (
                <div className="bg-white rounded-2xl p-8 mb-6 prose prose-slate max-w-none"
                  dangerouslySetInnerHTML={{ __html: activeChapter.articleContent ?? '<p>No content yet.</p>' }} />
              )}

              {/* PPT */}
              {activeChapter.contentType === 'ppt' && activeChapter.pptUrl && (
                <div className="bg-white rounded-2xl overflow-hidden mb-6 h-[60vh]">
                  <iframe src={activeChapter.pptUrl} className="w-full h-full" />
                </div>
              )}

              {/* QUIZ */}
              {activeChapter.contentType === 'quiz' && (
                <div className="mb-6">
                  {quizResult ? (
                    /* Quiz Result */
                    <div className={`rounded-2xl p-6 mb-6 ${quizResult.passed ? 'bg-emerald-900/30 border border-emerald-500/30' : 'bg-red-900/30 border border-red-500/30'}`}>
                      <div className="flex items-center gap-3 mb-4">
                        {quizResult.passed
                          ? <CheckCircle2 size={28} className="text-emerald-400" />
                          : <AlertCircle size={28} className="text-red-400" />}
                        <div>
                          <h3 className={`font-bold text-lg ${quizResult.passed ? 'text-emerald-300' : 'text-red-300'}`}>
                            {quizResult.passed ? `🎉 Passed! Score: ${quizResult.score}%` : `Score: ${quizResult.score}% — Need ${quizResult.passingScore}% to pass`}
                          </h3>
                          {quizResult.passed && <p className="text-emerald-400 text-sm">Module quiz complete! A blockchain certificate has been issued.</p>}
                        </div>
                      </div>
                      {quizResult.results?.map((r: any, i: number) => (
                        <div key={i} className={`p-3 rounded-xl mb-2 ${r.isCorrect ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                          <p className="text-white text-sm font-medium">{r.question}</p>
                          <p className={`text-xs mt-1 ${r.isCorrect ? 'text-emerald-300' : 'text-red-300'}`}>
                            Your answer: {r.yourAnswer} {r.isCorrect ? '✓' : `✗ (Correct: ${r.correctAnswer})`}
                          </p>
                          {r.explanation && <p className="text-slate-400 text-xs mt-1">{r.explanation}</p>}
                        </div>
                      ))}
                      {!quizResult.passed && (
                        <button onClick={() => { setQuizResult(null); setQuizAnswers([]); }}
                          className="mt-3 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-xl transition-colors">
                          Try Again
                        </button>
                      )}
                    </div>
                  ) : (
                    /* Quiz Questions */
                    <div className="space-y-5">
                      {activeChapter.quizQuestions?.map((q, qi) => (
                        <div key={qi} className="bg-slate-800 rounded-2xl p-5">
                          <p className="text-white font-semibold mb-4">{qi + 1}. {q.question}</p>
                          <div className="space-y-2">
                            {q.options.map((opt, oi) => (
                              <button key={oi} onClick={() => {
                                  const a = [...quizAnswers]; a[qi] = opt; setQuizAnswers(a);
                                }}
                                className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all border ${
                                  quizAnswers[qi] === opt
                                    ? 'bg-blue-600 text-white border-blue-500 font-medium'
                                    : 'border-slate-600 text-slate-300 hover:border-blue-500 hover:bg-slate-700'
                                }`}>
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={handleSubmitQuiz}
                        disabled={submitting || quizAnswers.filter(Boolean).length < (activeChapter.quizQuestions?.length ?? 0)}
                        className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold rounded-xl transition-colors">
                        {submitting ? 'Submitting...' : 'Submit Quiz'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Complete button for non-quiz chapters */}
              {activeChapter.contentType !== 'quiz' && !activeChapter.isCompleted && (
                <button onClick={handleCompleteChapter} disabled={completing}
                  className="mb-6 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  {completing ? 'Marking complete...' : 'Mark as Complete'}
                </button>
              )}

              {/* Nav */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                <button onClick={() => prevChapter && setActiveChapter(prevChapter)}
                  disabled={!prevChapter}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-white text-sm rounded-xl transition-colors">
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="text-slate-500 text-xs">{currentIdx + 1} / {allChapters.length}</span>
                <button onClick={() => nextChapter && setActiveChapter(nextChapter)}
                  disabled={!nextChapter}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white text-sm rounded-xl transition-colors">
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-slate-500">Select a chapter to begin</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
