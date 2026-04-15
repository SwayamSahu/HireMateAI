import api from './client';
import type { FeedbackReport } from '@/types';

export const feedbackApi = {
  getFeedback: async (sessionId: string) => {
    const res = await api.get(`/feedback/${sessionId}`);
    if (res.status === 202) {
      return { status: 'processing' };
    }
    return res.data.data as FeedbackReport;
  },

  regenerateFeedback: async (sessionId: string) => {
    const res = await api.post(`/sessions/${sessionId}/regenerate-feedback`);
    return res.data;
  },

  listFeedback: async (page = 1, pageSize = 10) => {
    const res = await api.get('/feedback/', { params: { page, page_size: pageSize } });
    return res.data;
  },
};
