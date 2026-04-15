import api from './client';
import type { Plan } from '@/types';

export const plansApi = {
  getPlans: async (): Promise<Plan[]> => {
    const res = await api.get('/plans/');
    return res.data.data as Plan[];
  },

  getUsage: async () => {
    const res = await api.get('/plans/usage');
    return res.data.data;
  },

  upgradePlan: async (plan: string) => {
    const res = await api.post('/plans/upgrade', { plan });
    return res.data;
  },
};
