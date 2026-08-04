import axios from 'axios';
import { io } from 'socket.io-client';

const isProd = import.meta.env.PROD;
const rawApi = import.meta.env.VITE_API_URL;
const rawSocket = import.meta.env.VITE_SOCKET_URL;

/** Empty string = same-origin (nginx :8082). Dev defaults to local API. */
export const API_BASE =
  rawApi !== undefined && String(rawApi).trim() !== ''
    ? String(rawApi).trim()
    : isProd
      ? ''
      : 'http://localhost:5000';

export const SOCKET_URL =
  rawSocket !== undefined && String(rawSocket).trim() !== ''
    ? String(rawSocket).trim()
    : isProd
      ? undefined
      : API_BASE || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

const AUTH_KEYS = ['token', 'user'];

/** Prefer persistent localStorage, fall back to sessionStorage (non-remember login). */
export const getAuthToken = () =>
  localStorage.getItem('token') || sessionStorage.getItem('token') || '';

export const getAuthUser = () => {
  const raw = localStorage.getItem('user') || sessionStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setAuthSession = (token, user, remember = true) => {
  const store = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  AUTH_KEYS.forEach((key) => other.removeItem(key));
  store.setItem('token', token);
  store.setItem('user', JSON.stringify(user));
  if (remember) {
    localStorage.setItem('rememberAdmin', '1');
    if (user?.email) localStorage.setItem('rememberedAdminEmail', user.email);
  } else {
    localStorage.setItem('rememberAdmin', '0');
    localStorage.removeItem('rememberedAdminEmail');
  }
};

export const clearAuthSession = () => {
  AUTH_KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
};

export const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const createSocket = () =>
  io(SOCKET_URL, {
    path: '/socket.io/',
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

export const PASS_THRESHOLD = 60;

export const isPassing = (percentage) => Number(percentage) >= PASS_THRESHOLD;

export const statusLabel = {
  draft: 'Draft',
  lobby_open: 'Lobby Open',
  live: 'Live',
  ended: 'Ended',
  waiting: 'Waiting',
  attempting: 'Attempting',
  completed: 'Completed',
  online: 'Online',
  offline: 'Offline',
  disconnected: 'Disconnected',
};

export const statusTone = {
  draft: 'slate',
  lobby_open: 'amber',
  live: 'emerald',
  ended: 'rose',
  waiting: 'amber',
  attempting: 'cyan',
  completed: 'emerald',
  online: 'emerald',
  offline: 'slate',
  disconnected: 'rose',
};
