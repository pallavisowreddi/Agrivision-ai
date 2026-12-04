import { api } from './api';
import { User, AuthResponse, LoginRequest, RegisterRequest } from '../types';

export const authService = {
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/login', credentials);
    if (res.data.token) {
      localStorage.setItem('AGRIVISION_AUTH_TOKEN', res.data.token);
      localStorage.setItem('AGRIVISION_USER', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/register', data);
    if (res.data.token) {
      localStorage.setItem('AGRIVISION_AUTH_TOKEN', res.data.token);
      localStorage.setItem('AGRIVISION_USER', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await api.get<User>('/auth/me');
    localStorage.setItem('AGRIVISION_USER', JSON.stringify(res.data));
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.warn('Logout API error:', e);
    } finally {
      localStorage.removeItem('AGRIVISION_AUTH_TOKEN');
      localStorage.removeItem('AGRIVISION_USER');
    }
  },

  getStoredToken(): string | null {
    return localStorage.getItem('AGRIVISION_AUTH_TOKEN');
  },

  getStoredUser(): User | null {
    const stored = localStorage.getItem('AGRIVISION_USER');
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  },
};
