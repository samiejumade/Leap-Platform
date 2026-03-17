'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { coursesApi } from '@/lib/api';
import { Plus, BookOpen, Settings, Trash2, Eye, EyeOff, Save, X } from 'lucide-react';

interface CourseForm {
  title:       string;
  description: string;
  category:    string;
  difficulty:  string;
  durationHours: number;
  isPublished: boolean;
}

const defaultForm: CourseForm = { title: '', description: '', category: '', difficulty: 'beginner', durationHours: 0, isPublished: false };

export default function AdminCoursesPage() {
  const [courses, setCourses]     = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState<CourseForm>(defaultForm);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  const fetchCourses = () => {
    setLoading(true);
    coursesApi.list({ all: true }).then(r => setCourses(r.data || [])).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { fetchCourses(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await coursesApi.create(form);
      setForm(defaultForm);
      setShowForm(false);
      fetchCourses();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create course');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (course: any) => {
    try {
      await coursesApi.update(course.id, { isPublished: !course.isPublished });
      fetchCourses();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="section-title">Course Management</h1>
            <p className="text-slate-500 text-sm mt-1">Create and manage courses on the platform</p>
          </div>
          <button id="new-course-btn" onClick={() => setShowForm(!showForm)}
            className="btn-primary flex items-center gap-2 text-sm">
            {showForm ? <><X size={15}/> Cancel</> : <><Plus size={15}/> New Course</>}
          </button>
        </div>

        {/* Create Course Form */}
        {showForm && (
          <div className="glass-card p-6 mb-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-5">Create New Course</h2>
            <form id="course-form" onSubmit={handleCreate} className="grid md:grid-cols-2 gap-5">
              {error && <div className="md:col-span-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm">{error}</div>}

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Course Title *</label>
                <input id="course-title" type="text" required placeholder="e.g. Introduction to Blockchain"
                  className="input-field" value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                <textarea id="course-desc" rows={3} placeholder="What students will learn..."
                  className="input-field resize-none" value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                <input id="course-category" type="text" placeholder="e.g. Blockchain, AI, Web Dev"
                  className="input-field" value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })} />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Difficulty</label>
                <select id="course-difficulty" className="input-field" value={form.difficulty}
                  onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Duration (hours)</label>
                <input id="course-duration" type="number" min="0" placeholder="0"
                  className="input-field" value={form.durationHours}
                  onChange={e => setForm({ ...form, durationHours: parseInt(e.target.value) || 0 })} />
              </div>

              <div className="flex items-center">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className={`w-11 h-6 rounded-full transition-colors ${form.isPublished ? 'bg-indigo-600' : 'bg-white/15'}`}
                    onClick={() => setForm({ ...form, isPublished: !form.isPublished })}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform m-0.5 ${form.isPublished ? 'translate-x-5' : ''}`} />
                  </div>
                  <span className="text-sm text-slate-700">Publish immediately</span>
                </label>
              </div>

              <div className="md:col-span-2 flex justify-end gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
                <button id="save-course" type="submit" disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                  {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</> : <><Save size={14}/> Save Course</>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Courses List */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">All Courses ({courses.length})</h2>
          </div>
          {loading ? (
            <div className="p-6 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-16">
              <BookOpen size={40} className="mx-auto text-slate-700 mb-3" />
              <p className="text-slate-400">No courses yet. Create your first one!</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {courses.map(c => (
                <div key={c.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 bg-indigo-600/15 rounded-xl flex items-center justify-center flex-shrink-0">
                    <BookOpen size={16} className="text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{c.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{c.category || '—'} · {c.difficulty} · {c.lessons?.length ?? 0} lessons</p>
                  </div>
                  <span className={c.isPublished ? 'badge badge-success' : 'badge badge-pending'}>
                    {c.isPublished ? 'Published' : 'Draft'}
                  </span>
                  <button onClick={() => togglePublish(c)}
                    className="p-2 glass-card hover:bg-white/10 rounded-xl transition-colors"
                    title={c.isPublished ? 'Unpublish' : 'Publish'}>
                    {c.isPublished ? <EyeOff size={14} className="text-slate-400" /> : <Eye size={14} className="text-slate-400" />}
                  </button>
                  <button className="p-2 glass-card hover:bg-red-500/10 rounded-xl transition-colors group" title="Delete">
                    <Trash2 size={14} className="text-slate-400 group-hover:text-red-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
