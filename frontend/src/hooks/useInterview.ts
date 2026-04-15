import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsApi } from '@/api/sessions';
import { useSessionStore } from '@/store/sessionStore';
import type { Question } from '@/types';

interface InterviewState {
  sessionId: string | null;
  currentQuestion: Question | null;
  questionNumber: number;
  totalQuestions: number;
  isFollowUp: boolean;
  followUpText: string | null;
  isSubmitting: boolean;
  isComplete: boolean;
  error: string | null;
  interviewType: string | null;
}

export function useInterview(sessionIdParam: string) {
  const navigate = useNavigate();
  const sessionStore = useSessionStore();

  const [state, setState] = useState<InterviewState>({
    sessionId: sessionStore.sessionId || sessionIdParam,
    currentQuestion: sessionStore.currentQuestion,
    questionNumber: sessionStore.questionNumber,
    totalQuestions: sessionStore.totalQuestions,
    isFollowUp: false,
    followUpText: null,
    isSubmitting: false,
    isComplete: false,
    error: null,
    interviewType: sessionStore.interviewType,
  });

  // Resume from DB if store is empty (e.g., page reload)
  useEffect(() => {
    if (!sessionStore.currentQuestion && sessionIdParam) {
      sessionsApi.getSession(sessionIdParam).then((session) => {
        // Find first unanswered response
        const unanswered = session.responses.find((r) => r.answer_text === '');
        if (!unanswered || !unanswered.question_text) return;

        const question: Question = {
          id: unanswered.question_id,
          question_text: unanswered.question_text,
          follow_up_hint: null,
          difficulty: 3,
          tags: [],
        };

        setState((s) => ({
          ...s,
          currentQuestion: question,
          questionNumber: unanswered.question_order,
          totalQuestions: session.total_questions,
          interviewType: session.interview_type,
          isFollowUp: !!unanswered.ai_follow_up && !unanswered.follow_up_answer,
          followUpText: unanswered.ai_follow_up || null,
        }));

        sessionStore.setSession({
          sessionId: session.id,
          currentQuestion: question,
          questionNumber: unanswered.question_order,
          totalQuestions: session.total_questions,
          role: session.role,
          level: session.level || 'entry',
          interviewType: session.interview_type || 'behavioral',
        });
      }).catch(() => {});
    }
  }, [sessionIdParam]);

  const submitAnswer = useCallback(async (answerText: string, timeTaken: number) => {
    const { sessionId } = state;
    if (!sessionId) return;

    setState((s) => ({ ...s, isSubmitting: true, error: null }));

    try {
      const result = await sessionsApi.submitAnswer(sessionId, {
        answer_text: answerText,
        time_taken_seconds: timeTaken,
      });

      if (result.type === 'follow_up') {
        setState((s) => ({
          ...s,
          isSubmitting: false,
          isFollowUp: true,
          followUpText: result.follow_up_question || null,
        }));
      } else if (result.type === 'next_question' && result.next_question) {
        sessionStore.updateQuestion(result.next_question, result.question_number!);
        setState((s) => ({
          ...s,
          isSubmitting: false,
          isFollowUp: false,
          followUpText: null,
          currentQuestion: result.next_question!,
          questionNumber: result.question_number!,
          totalQuestions: result.total_questions ?? s.totalQuestions,
        }));
        // Clear draft for previous question
        localStorage.removeItem(`hiremate_draft_${sessionId}_q${state.questionNumber}`);
      } else if (result.type === 'session_complete') {
        await sessionsApi.completeSession(sessionId);
        setState((s) => ({ ...s, isSubmitting: false, isComplete: true }));
        localStorage.removeItem(`hiremate_draft_${sessionId}_q${state.questionNumber}`);
        setTimeout(() => navigate(`/feedback/${sessionId}`), 3000);
      }
    } catch (err) {
      setState((s) => ({
        ...s,
        isSubmitting: false,
        error: 'Network error. Your answer is saved. Try again.',
      }));
    }
  }, [state.sessionId, state.questionNumber, navigate, sessionStore]);

  return { ...state, submitAnswer };
}
