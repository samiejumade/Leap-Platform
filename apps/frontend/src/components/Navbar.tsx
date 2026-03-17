'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { BookOpen, Award, LayoutDashboard, LogOut, Menu, X, Shield } from 'lucide-react';
import { authApi } from '@/lib/api';

export default function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));
  }, []);

  const logout = async () => {
    try { await authApi.logout(); } catch (e) {}
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'instructor';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-200 backdrop-blur-xl bg-white/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={user ? '/student/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Shield size={16} className="text-white" />
            </div>
            <span className="font-bold text-slate-900 text-lg tracking-tight">MetaLearn</span>
          </Link>

          {/* Desktop Nav */}
          {user && (
            <div className="hidden md:flex items-center gap-6">
              <Link href="/student/dashboard" className="nav-link flex items-center gap-1.5 text-sm">
                <LayoutDashboard size={15} /> Dashboard
              </Link>
              <Link href="/student/courses" className="nav-link flex items-center gap-1.5 text-sm">
                <BookOpen size={15} /> Courses
              </Link>
              <Link href="/student/certificates" className="nav-link flex items-center gap-1.5 text-sm">
                <Award size={15} /> Certificates
              </Link>
              {isAdmin && (
                <>
                  <div className="w-px h-4 bg-slate-300" />
                  <Link href="/admin/dashboard" className="nav-link flex items-center gap-1.5 text-sm font-semibold text-blue-600">
                    <Shield size={15} /> Admin
                  </Link>
                  <Link href="/admin/courses" className="nav-link flex items-center gap-1.5 text-sm text-blue-600/80">
                    Courses
                  </Link>
                  <Link href="/admin/certificates" className="nav-link flex items-center gap-1.5 text-sm text-blue-600/80">
                    <Award size={13}/> Certs
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Right */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden md:flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
                    {user.fullName?.[0] ?? 'U'}
                  </div>
                  <button onClick={logout} className="nav-link flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300">
                    <LogOut size={14} /> Logout
                  </button>
                </div>
                <button className="md:hidden text-slate-900" onClick={() => setMenuOpen(!menuOpen)}>
                  {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/verify" className="nav-link text-sm font-medium mr-2">Verify</Link>
                <Link href="/login" className="btn-secondary text-sm py-1.5 px-4">Login</Link>
                <Link href="/register" className="btn-primary text-sm py-1.5 px-4">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && user && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-md">
          <Link href="/student/dashboard" className="block nav-link text-sm py-2">Dashboard</Link>
          <Link href="/student/courses"   className="block nav-link text-sm py-2">Courses</Link>
          <Link href="/student/certificates" className="block nav-link text-sm py-2">Certificates</Link>
          {isAdmin && <Link href="/admin/dashboard" className="block nav-link text-sm py-2 text-indigo-400">Admin</Link>}
          <button onClick={logout} className="block text-sm text-red-400 py-2">Logout</button>
        </div>
      )}
    </nav>
  );
}
