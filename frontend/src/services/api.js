import axios from 'axios';

const base = process.env.REACT_APP_API_URL || '';

export const api = axios.create({
  baseURL: base || undefined,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function fetchMe() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function fetchDashboard() {
  const { data } = await api.get('/dashboard');
  return data;
}

export async function predictDisease(formData) {
  const { data } = await api.post('/predict-disease', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function sendChat(message) {
  const { data } = await api.post('/chat', { message });
  return data;
}

export async function fetchChatStatus() {
  const { data } = await api.get('/chat/status');
  return data;
}

const TOKEN_KEY = 'plantpal_token';

export async function streamChat(message, { onToken, onDone, onError }) {
  const base = process.env.REACT_APP_API_URL || '';
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}/chat/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message }),
  });

  if (!res.ok) {
    const err = new Error('Chat stream failed');
    err.status = res.status;
    onError?.(err);
    throw err;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';
    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') {
        onDone?.();
        return;
      }
      try {
        onToken?.(JSON.parse(payload));
      } catch {
        onToken?.(payload);
      }
    }
  }
  onDone?.();
}

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post('/upload', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function fetchPlants() {
  const { data } = await api.get('/plants');
  return data;
}

export async function createPlant(payload) {
  const { data } = await api.post('/plants', payload);
  return data;
}

export async function updatePlant(id, payload) {
  const { data } = await api.patch(`/plants/${id}`, payload);
  return data;
}

export async function fetchDiseaseHistory() {
  const { data } = await api.get('/history/diseases');
  return data;
}

export async function fetchNotifications() {
  const { data } = await api.get('/notifications');
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.post('/notifications/mark-all-read');
  return data;
}

export function staticUrl(relPath) {
  if (!relPath) return '';
  if (relPath.startsWith('http')) return relPath;
  const root = process.env.REACT_APP_API_URL || '';
  return `${root}${relPath}`;
}
