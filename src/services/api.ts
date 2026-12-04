import axios from 'axios';

// Defaults to Vite proxy '/api' when in browser, or direct backend URL
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
export const REAL_GPS_ENABLED = import.meta.env.VITE_REAL_GPS_ENABLED !== 'false';

export const api = axios.create({
  baseURL: API_BASE_URL ? `${API_BASE_URL}/api` : '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('AGRIVISION_AUTH_TOKEN');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      // Session expired or invalid
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/signup') {
        // Can optionally clear token
      }
    }
    console.warn('Backend API request warning:', error?.message || error);
    return Promise.reject(error);
  }
);

// Returns true only when explicitly set to 'true' in localStorage
export const isDemoMode = (): boolean => {
  return DEMO_MODE || localStorage.getItem('AGRIVISION_DEMO_MODE') === 'true';
};

export const setDemoMode = (enabled: boolean): void => {
  localStorage.setItem('AGRIVISION_DEMO_MODE', enabled ? 'true' : 'false');
};
