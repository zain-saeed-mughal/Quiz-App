import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ListChecks,
  PlayCircle,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronLeft,
} from 'lucide-react';
import BaliTechMark from './BaliTechMark';
import balitechLogo from '../assets/balitech-logo.png';
import PoweredByGoConnectivo from './PoweredByGoConnectivo';
import { getAuthUser } from '../lib/api';
import Button from './ui/Button';
import Modal from './ui/Modal';

const links = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { key: 'create', label: 'Create Quiz', icon: BookOpen, to: '/admin/create' },
  { key: 'manage', label: 'Manage Quizzes', icon: ListChecks, to: '/admin/quizzes' },
  { key: 'live', label: 'Live Quiz Control', icon: PlayCircle, to: '/admin/live' },
  { key: 'participants', label: 'Participants', icon: Users, to: '/admin/participants' },
  { key: 'results', label: 'Results', icon: BarChart3, to: '/admin/results' },
];

const AppShell = ({ children, active, onLogout, title, subtitle }) => {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('sidebarCollapsed') === '1');
  const user = React.useMemo(() => getAuthUser(), []);

  React.useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [active]);

  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  React.useEffect(() => {
    localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  const handleLogout = () => {
    setConfirmOpen(false);
    onLogout();
    navigate('/login');
  };

  const NavLinks = ({ onNavigate, compact = false }) => (
    <nav className="space-y-1 p-2.5" aria-label="Admin">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = active === link.key;
        return (
          <Link
            key={link.key}
            to={link.to}
            onClick={onNavigate}
            title={link.label}
            className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-premium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400/70 ${
              isActive
                ? 'nav-active'
                : 'text-slate-400 hover:bg-slate-900/70 hover:text-white'
            } ${compact ? 'justify-center px-2' : ''}`}
          >
            <Icon className={`h-5 w-5 shrink-0 transition ${isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-white'}`} />
            <span
              className={`min-w-0 flex-1 whitespace-nowrap transition-all duration-300 ease-premium ${
                compact ? 'max-w-0 -translate-x-2 opacity-0' : 'max-w-[11rem] translate-x-0 opacity-100'
              }`}
            >
              {link.label}
            </span>
            {isActive && !compact ? (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]" aria-hidden />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="app-shell">
      <aside
        className={`sidebar-surface fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden transition-[width] duration-300 ease-premium lg:flex ${
          collapsed ? 'w-20' : 'w-60'
        }`}
      >
        <div
          className={`flex shrink-0 items-center border-b border-slate-800/70 transition-all duration-300 ${
            collapsed ? 'h-[4.75rem] justify-center px-2' : 'h-[4.75rem] px-3'
          }`}
        >
          {collapsed ? (
            <img
              src={balitechLogo}
              alt="BALI TECH"
              title="BALI TECH"
              className="h-9 w-12 object-contain object-center"
              draggable={false}
            />
          ) : (
            <div className="flex w-full min-w-0 flex-col items-center justify-center gap-0.5">
              <BaliTechMark size="sm" className="justify-center [&_img]:object-center" />
              <p className="w-full text-center text-[10px] font-medium leading-none tracking-wide text-slate-500">
                Online <span className="text-[#f58220]">Quiz</span>
              </p>
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <NavLinks compact={collapsed} />
        </div>
        <div className="shrink-0 space-y-2 border-t border-slate-800/70 p-2.5">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-800/80 px-3 py-2 text-xs text-slate-400 transition duration-200 hover:border-slate-600 hover:text-white"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <span className={`inline-flex transition-transform duration-300 ${collapsed ? 'rotate-180' : 'rotate-0'}`}>
              <ChevronLeft className="h-4 w-4" />
            </span>
            <span
              className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                collapsed ? 'max-w-0 opacity-0' : 'max-w-[5rem] opacity-100'
              }`}
            >
              Collapse
            </span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className={`flex w-full items-center rounded-2xl border border-slate-800/80 bg-slate-950/50 px-3 py-3 text-sm text-white transition duration-200 hover:border-rose-700/50 hover:text-rose-200 ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            <span
              className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                collapsed ? 'max-w-0 opacity-0' : 'max-w-[5rem] opacity-100'
              }`}
            >
              Logout
            </span>
            <LogOut className="h-4 w-4 shrink-0" />
          </button>
          {collapsed ? (
            <PoweredByGoConnectivo compact className="px-0.5 pt-1" />
          ) : (
            <PoweredByGoConnectivo size="sm" className="px-1 pt-1" />
          )}
        </div>
      </aside>

      <div className="topbar-surface sticky top-0 z-40 lg:hidden">
        <div className="flex min-h-[4.75rem] items-center justify-between gap-3 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] safe-px">
          <BaliTechMark size="sm" />
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/80 transition hover:border-cyan-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400/70"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-navy-950/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="absolute inset-y-0 right-0 flex w-[min(100%,20rem)] flex-col border-l border-slate-800 bg-navy-900 shadow-card pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 24, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
                <BaliTechMark size="sm" />
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </div>
              <div className="space-y-3 border-t border-slate-800 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button variant="danger" className="w-full" onClick={() => setConfirmOpen(true)}>
                  <LogOut className="h-4 w-4" /> Logout
                </Button>
                <PoweredByGoConnectivo size="sm" />
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <main
        className={`min-w-0 transition-[padding] duration-300 ease-premium ${
          collapsed ? 'lg:pl-20' : 'lg:pl-60'
        }`}
      >
        <div className="topbar-surface hidden h-[4.75rem] items-center px-6 lg:flex">
          <div className="flex w-full items-center justify-between gap-4">
            <div className="min-w-0 leading-snug">
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-cyan-400/80">Admin</p>
              <p className="mt-0.5 font-display text-lg font-semibold text-white">{title}</p>
              {subtitle ? <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/50 px-3 py-1.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-sm font-semibold text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]">
                  {(user?.name || user?.email || 'A').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{user?.name || 'Admin'}</p>
                  <p className="truncate text-xs text-slate-500">{user?.email || ''}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="shell-content-pad">
          <div className="mb-4 lg:hidden">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-cyan-400/80">Admin</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">{title}</h2>
            {subtitle ? <p className="mt-1 line-clamp-2 text-sm text-slate-400">{subtitle}</p> : null}
          </div>
          <motion.div
            key={active}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </div>
      </main>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Logout"
        description="You will need to sign in again to access the admin portal."
        size="sm"
        footer={
          <>
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="w-full sm:w-auto" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Logout
            </Button>
          </>
        }
      />
    </div>
  );
};

export default AppShell;
