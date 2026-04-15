import api from './client';
import type { User } from '@/types';

export const usersApi = {
  getProfile: async (): Promise<User> => {
    const res = await api.get('/users/profile');
    return res.data.data as User;
  },

  updateProfile: async (data: Partial<{
    full_name: string;
    target_role: string;
    target_company: string;
    interview_date: string;
    is_hired: boolean;
    hired_company: string;
  }>): Promise<User> => {
    const res = await api.put('/users/profile', data);
    return res.data.data as User;
  },
};
