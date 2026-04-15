import { create } from 'zustand';
import type { Question } from '@/types';

interface SessionState {
  sessionId: string | null;
  currentQuestion: Question | null;
  questionNumber: number;
  totalQuestions: number;
  role: string | null;
  level: string | null;
  interviewType: string | null;
  setSession: (data: {
    sessionId: string;
    currentQuestion: Question;
    questionNumber: number;
    totalQuestions: number;
    role: string;
    level: string;
    interviewType: string;
  }) => void;
  updateQuestion: (question: Question, questionNumber: number) => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionState>()((set) => ({
  sessionId: null,
  currentQuestion: null,
  questionNumber: 1,
  totalQuestions: 5,
  role: null,
  level: null,
  interviewType: null,
  setSession: (data) =>
    set({
      sessionId: data.sessionId,
      currentQuestion: data.currentQuestion,
      questionNumber: data.questionNumber,
      totalQuestions: data.totalQuestions,
      role: data.role,
      level: data.level,
      interviewType: data.interviewType,
    }),
  updateQuestion: (question, questionNumber) =>
    set({ currentQuestion: question, questionNumber }),
  clearSession: () =>
    set({
      sessionId: null,
      currentQuestion: null,
      questionNumber: 1,
      totalQuestions: 5,
      role: null,
      level: null,
      interviewType: null,
    }),
}));
