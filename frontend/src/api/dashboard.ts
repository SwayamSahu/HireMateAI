import api from './client';
import type { DashboardStats } from '@/types';

export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => {
    const res = await api.get('/dashboard/stats');
    return res.data.data as DashboardStats;
  },

  getRecent: async () => {
    const res = await api.get('/dashboard/recent');
    return res.data.data;
  },

  getProgress: async () => {
    const res = await api.get('/dashboard/progress');
    return res.data.data;
  },
};
