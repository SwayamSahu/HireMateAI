import api from './client';
import type { ReferralStats } from '@/types';

export const referralApi = {
  getStats: async (): Promise<ReferralStats> => {
    const res = await api.get('/referral/stats');
    return res.data.data as ReferralStats;
  },

  listReferrals: async (page = 1, pageSize = 10) => {
    const res = await api.get('/referral/list', { params: { page, page_size: pageSize } });
    return res.data;
  },

  logInvite: async (email?: string) => {
    const res = await api.post('/referral/invite', { email });
    return res.data.data;
  },
};
