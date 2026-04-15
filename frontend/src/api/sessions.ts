import api from './client';
import type { SessionListItem, SessionDetail, Question } from '@/types';

export interface StartSessionData {
  role: string;
  level: string;
  interview_type: string;
  total_questions: number;
}

export interface StartSessionResponse {
  session_id: string;
  first_question: Question;
  question_number: number;
  total_questions: number;
}

export interface RespondData {
  answer_text: string;
  time_taken_seconds?: number;
}

export interface RespondResult {
  type: 'follow_up' | 'next_question' | 'session_complete';
  follow_up_question?: string;
  next_question?: Question;
  question_number?: number;
  total_questions?: number;
}

export const sessionsApi = {
  getConfig: async () => {
    const res = await api.get('/sessions/config');
    return res.data.data;
  },

  startSession: async (data: StartSessionData): Promise<StartSessionResponse> => {
    const res = await api.post('/sessions/start', data);
    return res.data.data as StartSessionResponse;
  },

  listSessions: async (page = 1, pageSize = 10) => {
    const res = await api.get('/sessions/', { params: { page, page_size: pageSize } });
    return res.data;
  },

  getSession: async (id: string): Promise<SessionDetail> => {
    const res = await api.get(`/sessions/${id}`);
    return res.data.data as SessionDetail;
  },

  submitAnswer: async (sessionId: string, data: RespondData): Promise<RespondResult> => {
    const res = await api.post(`/sessions/${sessionId}/respond`, data);
    return res.data.data as RespondResult;
  },

  completeSession: async (sessionId: string) => {
    const res = await api.post(`/sessions/${sessionId}/complete`);
    return res.data;
  },
};
