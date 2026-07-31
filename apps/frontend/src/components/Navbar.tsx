'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { BookOpen, Award, LayoutDashboard, LogOut, Menu, X, Shield, ChevronDown, Search, GraduationCap } from 'lucide-react';
import { authApi } from '@/lib/api';

export default function Navbar() {
  const router   = useRouter();
  const pathname = usePathname();
  const [user, setUser]         = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const logout = async () => {
    try { await authApi.logout(); } catch (e) {}
    localStorage.removeItem('user');
    setUser(null);
    router.push('/');
  };

  const isAdmin   = user?.role === 'admin' || user?.role === 'instructor';
  const isLearning = pathname?.startsWith('/learn/');

  // Learning mode — minimal navbar
  if (isLearning) {
    return (
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900 border-b border-slate-700 h-14 flex items-center px-4 gap-4">
        <Link href="/courses" className="flex items-center gap-2 text-white font-bold text-base">
          <GraduationCap size={20} className="text-blue-400" />
          <span>Leap</span>
        </Link>
        <div className="flex-1" />
        {user && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
              {user.fullName?.[0] ?? 'U'}
            </div>
            <button onClick={logout} className="text-slate-400 hover:text-white text-sm transition-colors">
              <LogOut size={16} />
            </button>
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white shadow-md border-b border-slate-200' : 'bg-white border-b border-slate-200'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href={user ? '/courses' : '/'} className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <GraduationCap size={18} className="text-white" />
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-lg leading-none">Leap</span>
              <span className="block text-xs text-blue-600 font-semibold leading-none tracking-wide">PLATFORM</span>
            </div>
          </Link>

          {/* Center nav */}
          <div className="hidden md:flex items-center gap-1">
            <Link href="/courses"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${pathname === '/courses' ? 'text-blue-600 bg-blue-50' : 'text-slate-700 hover:text-blue-600 hover:bg-blue-50'}`}>
              Browse Courses
            </Link>
            <Link href="/verify"
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${pathname === '/verify' ? 'text-blue-600 bg-blue-50' : 'text-slate-700 hover:text-blue-600 hover:bg-blue-50'}`}>
              Verify Certificate
            </Link>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {/* Student links */}
                <div className="hidden md:flex items-center gap-1">
                  <Link href="/student/dashboard"
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${pathname?.startsWith('/student') ? 'text-blue-600 bg-blue-50' : 'text-slate-700 hover:bg-slate-100'}`}>
                    <LayoutDashboard size={15} className="inline mr-1.5" />My Learning
                  </Link>
                  <Link href="/student/certificates"
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${pathname === '/student/certificates' ? 'text-blue-600 bg-blue-50' : 'text-slate-700 hover:bg-slate-100'}`}>
                    <Award size={15} className="inline mr-1.5" />Certificates
                  </Link>
                  {isAdmin && (
                    <>
                      <div className="w-px h-5 bg-slate-200 mx-1" />
                      <Link href="/admin/dashboard"
                        className="px-3 py-2 rounded-lg text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors">
                        <Shield size={14} className="inline mr-1" />Admin
                      </Link>
                    </>
                  )}
                </div>
                {/* Avatar */}
                <div className="flex items-center gap-2 ml-2">
                  <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-sm font-bold text-white cursor-pointer select-none">
                    {user.fullName?.[0] ?? 'U'}
                  </div>
                  <button onClick={logout} className="hidden md:flex items-center gap-1 text-sm text-slate-500 hover:text-red-500 transition-colors px-2">
                    <LogOut size={14} />
                  </button>
                </div>
                <button className="md:hidden text-slate-700" onClick={() => setMenuOpen(!menuOpen)}>
                  {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="text-sm font-medium text-slate-700 hover:text-blue-600 px-3 py-2 transition-colors">
                  Log in
                </Link>
                <Link href="/register" className="text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && user && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 shadow-lg">
          <Link href="/courses"          className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg">Browse Courses</Link>
          <Link href="/student/dashboard" className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg">My Learning</Link>
          <Link href="/student/certificates" className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg">Certificates</Link>
          <Link href="/verify"           className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg">Verify Certificate</Link>
          {isAdmin && <Link href="/admin/dashboard" className="block px-3 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg">Admin Dashboard</Link>}
          <button onClick={logout} className="block w-full text-left px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-lg">Logout</button>
        </div>
      )}
    </nav>
  );
}
