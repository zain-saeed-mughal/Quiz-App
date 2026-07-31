import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import BaliTechMark from '../components/BaliTechMark';
import PoweredByGoConnectivo from '../components/PoweredByGoConnectivo';
import { api } from '../lib/api';
import { fadeUp, usePrefersReducedMotion } from '../lib/motion';

const LoginPage = ({ onAuth }) => {
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const reduced = usePrefersReducedMotion();

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = { email: form.email.trim().toLowerCase(), password: form.password };
      const res = await api.post('/api/auth/login', payload);
      if (res.data.user.role !== 'admin') {
        setError('Only admin accounts can sign in.');
        return;
      }
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      if (form.remember) localStorage.setItem('rememberAdmin', '1');
      else localStorage.removeItem('rememberAdmin');
      onAuth(res.data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070d18] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_-5%,rgba(245,130,32,0.18),transparent_55%),radial-gradient(ellipse_50%_40%_at_100%_100%,rgba(34,211,238,0.08),transparent_50%)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 28%, rgba(245,130,32,0.06) 0 1.5px, transparent 2.5px), radial-gradient(circle at 82% 72%, rgba(148,163,184,0.05) 0 1.5px, transparent 2.5px)',
          backgroundSize: '44px 44px',
        }}
      />

      <div className="relative mx-auto flex min-h-screen max-w-md items-center justify-center px-4 py-10 sm:px-6">
        <motion.div className="w-full" {...fadeUp(reduced)}>
          <div className="mb-8 flex flex-col items-center text-center">
            <motion.div
              className="flex w-full justify-center"
              initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45 }}
            >
              <BaliTechMark size="lg" className="justify-center" />
            </motion.div>
            <motion.p
              className="mt-5 font-display text-lg font-semibold tracking-tight text-white sm:text-xl"
              {...fadeUp(reduced, 0.08)}
            >
              Online <span className="text-[#f58220]">Quiz</span>
            </motion.p>
            <motion.h1
              className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl"
              {...fadeUp(reduced, 0.12)}
            >
              Admin sign-in
            </motion.h1>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
              Welcome back. Sign in to manage live quizzes.
            </p>
          </div>

          <motion.div
            className="rounded-3xl border border-slate-800/90 bg-[#0c1526]/90 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-7"
            {...fadeUp(reduced, 0.16)}
          >
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="space-y-2">
                <label htmlFor="admin-email" className="text-sm font-medium text-slate-300">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@company.com"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 pl-10 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-[#f58220] focus:ring-2 focus:ring-[#f58220]/25"
                  />
                </div>
                {fieldErrors.email ? <p className="text-xs text-rose-400">{fieldErrors.email}</p> : null}
              </div>

              <div className="space-y-2">
                <label htmlFor="admin-password" className="text-sm font-medium text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 pl-10 pr-12 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-[#f58220] focus:ring-2 focus:ring-[#f58220]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-slate-400 transition hover:text-[#f58220]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password ? <p className="text-xs text-rose-400">{fieldErrors.password}</p> : null}
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-400">
                <input
                  type="checkbox"
                  checked={form.remember}
                  onChange={(e) => setForm((p) => ({ ...p, remember: e.target.checked }))}
                  className="h-4 w-4 accent-[#f58220]"
                />
                Remember me on this device
              </label>

              {error ? (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f58220] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(245,130,32,0.35)] transition hover:bg-[#e57412] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f58220] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : null}
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </motion.div>

          <div className="mt-8 flex flex-col items-center gap-4">
            <div className="h-px w-24 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
            <PoweredByGoConnectivo size="md" />
            <p className="text-center text-[11px] text-slate-500">BALI TECH Pvt Ltd · Online Quiz</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
