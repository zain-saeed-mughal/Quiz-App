import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import BaliTechMark from '../components/BaliTechMark';
import PoweredByGoConnectivo from '../components/PoweredByGoConnectivo';
import MercuryLoginBackdrop from '../components/ui/MercuryLoginBackdrop';
import { api, setAuthSession } from '../lib/api';

/**
 * Admin login — Mercury liquid UI applied only here (looks best on auth).
 * Auth / API behavior unchanged.
 */
const LoginPage = ({ onAuth }) => {
  const [form, setForm] = useState(() => {
    const flag = localStorage.getItem('rememberAdmin');
    const remembered = flag === '1';
    return {
      email: remembered ? localStorage.getItem('rememberedAdminEmail') || '' : '',
      password: '',
      remember: flag !== '0',
    };
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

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
      const payload = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
        remember: Boolean(form.remember),
      };
      const res = await api.post('/api/auth/login', payload);
      if (res.data.user.role !== 'admin') {
        setError('Only admin accounts can sign in.');
        return;
      }
      setAuthSession(res.data.token, res.data.user, Boolean(form.remember));
      onAuth(res.data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mercury-wrapper">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');

        .mercury-wrapper {
          --bg: #080c14;
          --mercury: #67e8f9;
          --mercury-mid: #22d3ee;
          --accent: #ffffff;
          --text-dim: rgba(148, 163, 184, 0.85);
          --filter-goo: url('#gooey');
          --brand-orange: #f58220;

          background:
            radial-gradient(ellipse 90% 55% at 50% -8%, rgba(34, 211, 238, 0.16), transparent 55%),
            radial-gradient(ellipse 50% 40% at 100% 100%, rgba(245, 130, 32, 0.1), transparent 50%),
            radial-gradient(ellipse 40% 35% at 0% 80%, rgba(59, 130, 246, 0.12), transparent 50%),
            var(--bg);
          color: var(--accent);
          font-family: 'DM Sans', 'Inter', sans-serif;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          overflow-x: hidden;
          overflow-y: visible;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          position: relative;
          padding-top: max(1.5rem, env(safe-area-inset-top));
          padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
        }

        @media (min-width: 640px) {
          .mercury-wrapper {
            align-items: center;
            padding-top: max(2rem, env(safe-area-inset-top));
            padding-bottom: max(2rem, env(safe-area-inset-bottom));
          }
        }

        .mercury-wrapper * {
          box-sizing: border-box;
          -webkit-font-smoothing: antialiased;
        }

        .svg-filter-hidden {
          position: absolute;
          width: 0;
          height: 0;
        }

        .stage {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 0;
          overflow: hidden;
          filter: var(--filter-goo);
          opacity: 0.6;
          pointer-events: none;
        }

        .blob {
          position: absolute;
          background: linear-gradient(135deg, var(--mercury), #0e7490);
          border-radius: 50%;
          filter: blur(20px);
          animation: mercury-float 20s infinite alternate ease-in-out;
          box-shadow:
            inset -10px -10px 20px rgba(2, 6, 23, 0.55),
            10px 10px 30px rgba(34, 211, 238, 0.18);
          transition: margin 0.1s ease-out;
        }

        .blob:nth-child(even) {
          background: linear-gradient(135deg, #fdba74, #f58220);
          box-shadow:
            inset -10px -10px 20px rgba(2, 6, 23, 0.45),
            10px 10px 28px rgba(245, 130, 32, 0.16);
        }

        @keyframes mercury-float {
          0% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(10vw, 20vh) scale(1.2); }
          66% { transform: translate(-5vw, 10vh) scale(0.8); }
          100% { transform: translate(5vw, -10vh) scale(1.1); }
        }

        .auth-container {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 440px;
          margin: 0 12px;
          padding: 28px 20px 24px;
          padding-left: max(1.25rem, env(safe-area-inset-left));
          padding-right: max(1.25rem, env(safe-area-inset-right));
          border-radius: 28px;
          background:
            linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03) 40%, rgba(34, 211, 238, 0.05)),
            rgba(8, 16, 32, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            0 30px 80px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(34, 211, 238, 0.08),
            inset 0 1px 0 rgba(255, 255, 255, 0.18),
            inset 0 -1px 0 rgba(255, 255, 255, 0.04);
          backdrop-filter: blur(28px) saturate(170%);
          -webkit-backdrop-filter: blur(28px) saturate(170%);
          overflow: hidden;
        }

        .auth-container::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            radial-gradient(ellipse 80% 50% at 10% -10%, rgba(34, 211, 238, 0.18), transparent 55%),
            radial-gradient(ellipse 60% 40% at 100% 100%, rgba(245, 130, 32, 0.1), transparent 50%);
          opacity: 0.9;
        }

        .auth-container > * {
          position: relative;
          z-index: 1;
        }

        @media (min-width: 640px) {
          .auth-container {
            margin: 0;
            padding: 40px 36px 32px;
            border-radius: 32px;
          }
        }

        .header {
          margin-bottom: 32px;
          text-align: left;
        }

        @media (min-width: 640px) {
          .header {
            margin-bottom: 48px;
          }
        }

        .brand-id {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 4px;
          text-transform: uppercase;
          color: var(--text-dim);
          margin-bottom: 8px;
          display: block;
        }

        .header h1 {
          font-family: 'Sora', 'DM Sans', sans-serif;
          font-weight: 800;
          font-size: clamp(2.4rem, 8vw, 3rem);
          line-height: 0.92;
          letter-spacing: -2px;
          margin: 0;
        }

        .header h1 .accent {
          color: var(--brand-orange);
        }

        .header-copy {
          margin-top: 14px;
          font-size: 14px;
          line-height: 1.5;
          color: var(--text-dim);
          max-width: 22rem;
        }

        .form-group {
          position: relative;
          margin-bottom: 28px;
          transition: transform 0.4s cubic-bezier(0.2, 1, 0.3, 1);
        }

        .form-group:focus-within {
          transform: none;
        }

        @media (min-width: 640px) {
          .form-group:focus-within {
            transform: translateX(10px);
          }
        }

        .form-group label {
          display: block;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: var(--text-dim);
          margin-bottom: 12px;
          text-transform: uppercase;
        }

        .form-group input {
          width: 100%;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 14px;
          color: #ffffff;
          padding: 14px 14px;
          font-size: 16px;
          outline: none;
          transition: border-color 0.3s, background-color 0.3s, box-shadow 0.3s;
        }

        @media (min-width: 640px) {
          .form-group input {
            font-size: 17px;
            padding: 15px 16px;
          }
        }

        .form-group input::placeholder {
          color: rgba(255, 255, 255, 0.28);
        }

        .form-group:focus-within input {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(34, 211, 238, 0.45);
          box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.12);
        }

        .input-row {
          position: relative;
        }

        .input-row input {
          padding-right: 44px;
        }

        .toggle-eye {
          position: absolute;
          right: 6px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: var(--text-dim);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          padding: 0;
          border-radius: 10px;
        }

        .toggle-eye:hover {
          color: var(--brand-orange);
        }

        .toggle-eye:focus-visible {
          outline: 2px solid rgba(34, 211, 238, 0.7);
          outline-offset: 2px;
          color: var(--mercury-mid);
        }

        .input-glow {
          display: none;
        }

        .form-group:focus-within .input-glow {
          width: 100%;
        }

        .field-error {
          margin-top: 8px;
          font-size: 12px;
          color: #fb7185;
        }

        .remember-row {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 14px;
          color: var(--text-dim);
          min-height: 44px;
          margin-bottom: 8px;
          cursor: pointer;
          user-select: none;
        }

        .remember-row input {
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          accent-color: #22d3ee;
        }

        .form-error {
          margin: 12px 0 0;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid rgba(251, 113, 133, 0.35);
          background: rgba(251, 113, 133, 0.12);
          backdrop-filter: blur(8px);
          color: #fda4af;
          font-size: 13px;
        }

        .submit-wrap {
          margin-top: 32px;
          position: relative;
          filter: var(--filter-goo);
        }

        .btn-base {
          background: rgba(255, 255, 255, 0.95);
          color: #000;
          border: 1px solid rgba(255, 255, 255, 0.35);
          border-radius: 16px;
          padding: 18px 40px;
          font-size: 14px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 2px;
          cursor: pointer;
          width: 100%;
          min-height: 52px;
          position: relative;
          z-index: 2;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.5);
          transition: opacity 0.2s, transform 0.2s, box-shadow 0.2s;
        }

        .btn-base:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.5);
        }

        .btn-base:disabled {
          cursor: not-allowed;
          opacity: 0.7;
        }

        .mercury-drop {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #67e8f9, #22d3ee);
          transform: translate(-50%, -50%);
          z-index: 1;
          border-radius: 16px;
          transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .submit-wrap:hover .mercury-drop {
          transform: translate(-50%, -50%) scale(1.05, 1.2);
          filter: brightness(1.2);
        }

        .footer-block {
          margin-top: 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .footer-meta {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--text-dim);
        }

        @media (prefers-reduced-motion: reduce) {
          .blob { animation: none; }
          .form-group:focus-within { transform: none; }
        }
      `}</style>

      <MercuryLoginBackdrop />

      <main className="auth-container">
        <header className="header">
          <div style={{ marginBottom: 20 }}>
            <BaliTechMark size="md" />
          </div>
          <span className="brand-id">Online Quiz · Admin</span>
          <h1>
            Sign in
            <br />
            <span className="accent">to play.</span>
          </h1>
          <p className="header-copy">Manage live quizzes, participants, and results from one place.</p>
        </header>

        <form autoComplete="off" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="admin-email">User identity</label>
            <input
              id="admin-email"
              type="email"
              placeholder="admin@company.com"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            <div className="input-glow" />
            {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Sequence key</label>
            <div className="input-row">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                required
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                className="toggle-eye"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="input-glow" />
            {fieldErrors.password ? <p className="field-error">{fieldErrors.password}</p> : null}
          </div>

          <label className="remember-row">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={(e) => setForm((p) => ({ ...p, remember: e.target.checked }))}
            />
            Remember me on this device
          </label>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="submit-wrap">
            <div className="mercury-drop" />
            <button type="submit" className="btn-base" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>

        <div className="footer-block">
          <PoweredByGoConnectivo size="md" />
          <p className="footer-meta">BALI TECH · Online Quiz</p>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
