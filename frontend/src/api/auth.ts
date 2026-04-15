import api from './client';
import type { User } from '@/types';

export interface RegisterData {
  email: string;
  password: string;
  full_name?: string;
  target_role?: string;
  target_company?: string;
  interview_date?: string;
  referral_code?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authApi = {
  register: async (data: RegisterData) => {
    const res = await api.post('/auth/register', data);
    return res.data.data as AuthResponse;
  },

  login: async (data: LoginData) => {
    const res = await api.post('/auth/login', data);
    return res.data.data as AuthResponse;
  },

  logout: async () => {
    await api.post('/auth/logout');
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data.data as User;
  },

  refresh: async () => {
    const res = await api.post('/auth/refresh');
    return res.data.data as { access_token: string };
  },
};
