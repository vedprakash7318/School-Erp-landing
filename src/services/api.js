import axios from 'axios';

const resolveApiBaseUrl = () => {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const apiUrl = (import.meta.env.VITE_API_URL || '').trim();
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim();

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const explicitFullUrl = /^https?:\/\//i.test(apiBase)
    ? apiBase
    : /^https?:\/\//i.test(apiUrl)
    ? apiUrl
    : !isLocalHost && /^https?:\/\//i.test(backendUrl)
    ? backendUrl
    : '';

  if (explicitFullUrl) {
    const clean = explicitFullUrl.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }

  return apiBase || apiUrl || '/api';
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

export default api;
