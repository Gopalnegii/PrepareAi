import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL;

if (!rawApiUrl) {
  console.error(
    '[ENV ERROR] VITE_API_URL is not defined. Please set it in client/.env (see client/.env.example).'
  );
}

// Normalize trailing slashes and ensure /api suffix so both
// "https://host.com" and "https://host.com/api" work seamlessly.
const normalizeApiUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const API_URL = normalizeApiUrl(rawApiUrl);

export const TOKEN_KEY = 'prepare_ai_token';

const api = axios.create({
  baseURL: API_URL,
});

// Attach Bearer token from localStorage to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 Unauthorized responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
