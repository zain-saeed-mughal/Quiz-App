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
  ChevronRight,
} from 'lucide-react';
import BaliTechMark from './BaliTechMark';
import balitechLogo from '../assets/balitech-logo.png';
import PoweredByGoConnectivo from './PoweredByGoConnectivo';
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

const AppShell = ({ children, active, onLogout, title }) => {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(() => localStorage.getItem('sidebarCollapsed') === '1');
  const user = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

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
    <nav className="space-y-1.5 p-3">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = active === link.key;
        return (
          <Link
            key={link.key}
            to={link.to}
            onClick={onNavigate}
            title={link.label}
            className={`group flex items-center gap-3 overflow-hidden rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
              isActive
                ? 'bg-cyan-500/15 text-cyan-300 shadow-glow'
                : 'text-slate-300 hover:bg-slate-900 hover:text-white'
            } ${compact ? 'justify-center px-2' : ''}`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span
              className={`whitespace-nowrap transition-all duration-300 ease-out ${
                compact ? 'max-w-0 -translate-x-2 opacity-0' : 'max-w-[12rem] translate-x-0 opacity-100'
              }`}
            >
              {link.label}
            </span>
            {isActive && !compact ? (
              <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r border-slate-800/80 bg-navy-900/95 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        <div
          className={`flex shrink-0 items-center border-b border-slate-800/80 transition-all duration-300 ${
            collapsed ? 'h-16 justify-center px-2' : 'h-[4.75rem] px-3'
          }`}
        >
          {collapsed ? (
            <img
              src={balitechLogo}
              alt="BALI TECH"
              title="BALI TECH"
              className="h-10 w-14 object-contain object-left"
              draggable={false}
            />
          ) : (
            <div className="flex min-w-0 flex-col items-start gap-0.5">
              <BaliTechMark size="sm" />
              <p className="w-full text-center text-[10px] font-medium tracking-wide text-slate-500">
                Online <span className="text-[#f58220]">Quiz</span>
              </p>
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <NavLinks compact={collapsed} />
        </div>
        <div className="shrink-0 space-y-2 border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-800 px-3 py-2 text-xs text-slate-400 transition duration-200 hover:border-slate-600 hover:text-white"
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
            className={`flex w-full items-center rounded-2xl border border-slate-800 bg-slate-950/60 px-3 py-3 text-sm text-slate-200 transition duration-200 hover:border-rose-700/50 hover:text-rose-200 ${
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

      <div className="sticky top-0 z-40 border-b border-slate-800 bg-navy-950/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-3 py-3 safe-px">
          <BaliTechMark size="sm" />
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-slate-700 bg-slate-900 p-2.5"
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
              className="absolute inset-y-0 right-0 flex w-[min(100%,20rem)] flex-col border-l border-slate-800 bg-navy-900 shadow-card"
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 24, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
                <BaliTechMark size="sm" />
                <button type="button" aria-label="Close" onClick={() => setMobileOpen(false)} className="rounded-xl border border-slate-700 p-2">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </div>
              <div className="space-y-3 border-t border-slate-800 p-3">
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
        className={`min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        <div className="hidden h-16 items-center border-b border-slate-800 bg-gradient-to-r from-navy-900/90 via-slate-900/50 to-navy-900/40 px-6 backdrop-blur lg:flex">
          <div className="flex w-full items-center justify-between gap-4">
            <div className="min-w-0 leading-tight">
              <p className="text-[10px] uppercase tracking-[0.35em] text-cyan-400/80">Admin</p>
              <p className="font-display text-lg font-semibold text-white">{title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/50 px-3 py-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-sm font-semibold text-cyan-300">
                {(user?.name || user?.email || 'A').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user?.name || 'Admin'}</p>
                <p className="truncate text-xs text-slate-500">{user?.email || ''}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 pb-10 safe-px sm:p-6 lg:p-8">
          {/* Mobile-only page title — desktop already has it in the top gradient bar */}
          <h2 className="mb-4 font-display text-xl font-semibold text-white lg:hidden">{title}</h2>
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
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
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Logout
            </Button>
          </>
        }
      />
    </div>
  );
};

export default AppShell;
