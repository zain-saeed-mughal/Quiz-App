import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import BrandLogo from './components/BrandLogo';
import BaliTechMark from './components/BaliTechMark';
import { api, authHeaders, createSocket, clearAuthSession, getAuthToken, setAuthSession } from './lib/api';

import LoginPage from './pages/LoginPage';
import AdminDashboardHome from './pages/AdminDashboardHome';
import AdminCreateQuiz from './pages/AdminCreateQuiz';
import AdminManageQuizzes from './pages/AdminManageQuizzes';
import AdminLiveControl from './pages/AdminLiveControl';
import AdminParticipants from './pages/AdminParticipants';
import AdminResults from './pages/AdminResults';
import JoinQuizPage from './pages/JoinQuizPage';

const socket = createSocket();

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const isJoinRoute = location.pathname.startsWith('/join/');
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/api/auth/me', { headers: authHeaders() })
      .then((res) => {
        const nextUser = res.data.user || res.data;
        const normalized = { ...nextUser, id: nextUser.id || nextUser._id };
        if (normalized.role !== 'admin') {
          clearAuthSession();
          return;
        }
        setUser(normalized);
        const remember = localStorage.getItem('rememberAdmin') !== '0';
        setAuthSession(token, normalized, remember);
        socket.emit('registerAdmin', normalized.id);
      })
      .catch(() => {
        clearAuthSession();
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading && !isJoinRoute) {
    return (
      <div className="page-bg flex min-h-screen items-center justify-center">
        <div className="text-center">
          <BaliTechMark size="lg" className="mx-auto justify-center" />
          <p className="mt-4 font-display text-lg font-semibold text-white">
            Online <span className="text-[#f58220]">Quiz</span>
          </p>
          <p className="mt-2 text-sm text-slate-400">Loading…</p>
        </div>
      </div>
    );
  }

  const logout = () => {
    clearAuthSession();
    setUser(null);
  };

  return (
    <div className={isJoinRoute || location.pathname === '/login' ? 'text-[color:var(--text-primary)]' : 'page-bg min-h-screen text-[color:var(--text-primary)]'}>
      <Toaster
        position="top-center"
        containerStyle={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
        }}
        toastOptions={{
          className: 'text-sm !rounded-2xl !shadow-lg',
          style: {
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            maxWidth: 'min(92vw, 24rem)',
          },
          success: {
            iconTheme: { primary: '#22d3ee', secondary: '#0f172a' },
          },
          error: {
            iconTheme: { primary: '#fb7185', secondary: '#0f172a' },
          },
        }}
      />
      {!isJoinRoute && !isAdminRoute && location.pathname === '/login' ? null : null}
      {!isJoinRoute && !isAdminRoute && location.pathname !== '/login' ? (
        <nav className="topbar-surface">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:py-4">
            <BrandLogo size="sm" />
          </div>
        </nav>
      ) : null}
      <Routes>
        <Route path="/join/:code" element={<JoinQuizPage socket={socket} />} />
        <Route path="/login" element={<LoginPage onAuth={setUser} />} />
        <Route path="/admin" element={user?.role === 'admin' ? <AdminDashboardHome socket={socket} onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/admin/create" element={user?.role === 'admin' ? <AdminCreateQuiz onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/admin/quizzes" element={user?.role === 'admin' ? <AdminManageQuizzes onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/admin/live" element={user?.role === 'admin' ? <AdminLiveControl socket={socket} onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/admin/participants" element={user?.role === 'admin' ? <AdminParticipants onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/admin/results" element={user?.role === 'admin' ? <AdminResults onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={user?.role === 'admin' ? '/admin' : '/login'} />} />
      </Routes>
    </div>
  );
};

export default App;
