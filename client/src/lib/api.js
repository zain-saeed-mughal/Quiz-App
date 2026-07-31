import axios from 'axios';
import { io } from 'socket.io-client';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE;

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export const authHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const createSocket = () =>
  io(SOCKET_URL, {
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
