import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import BrandLogo from './components/BrandLogo';
import BaliTechMark from './components/BaliTechMark';
import { api, authHeaders, createSocket } from './lib/api';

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
    const token = localStorage.getItem('token');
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
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          return;
        }
        setUser(normalized);
        localStorage.setItem('user', JSON.stringify(normalized));
        socket.emit('registerAdmin', normalized.id);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      <Toaster
        position="top-center"
        toastOptions={{
          className: 'text-sm',
          style: {
            background: '#0a1628',
            color: '#f8fafc',
            border: '1px solid rgba(148,163,184,0.2)',
            maxWidth: '92vw',
          },
        }}
      />
      {!isJoinRoute && !isAdminRoute && location.pathname === '/login' ? null : null}
      {!isJoinRoute && !isAdminRoute && location.pathname !== '/login' ? (
        <nav className="border-b border-slate-800 bg-navy-900/80 backdrop-blur">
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
