import api from './client';

export const benchmarkApi = {
  getMyHistory: async () => {
    const res = await api.get('/benchmark/me');
    return res.data.data;
  },

  getMyPercentile: async () => {
    const res = await api.get('/benchmark/percentile');
    return res.data.data;
  },

  getLeaderboard: async () => {
    const res = await api.get('/benchmark/leaderboard');
    return res.data.data;
  },
};
