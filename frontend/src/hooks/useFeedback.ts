import { useState, useEffect, useRef, useCallback } from 'react';
import { feedbackApi } from '@/api/feedback';
import type { FeedbackReport } from '@/types';

export function useFeedback(sessionId: string) {
  const [feedback, setFeedback] = useState<FeedbackReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const startPolling = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setFeedback(null);
    setIsLoading(true);
    setIsProcessing(false);
    intervalRef.current = window.setInterval(fetchFeedback, 3000);
    fetchFeedback();
  }, [sessionId]);

  async function fetchFeedback() {
    try {
      const data = await feedbackApi.getFeedback(sessionId);
      if ('status' in data && data.status === 'processing') {
        setIsProcessing(true);
        setIsLoading(false);
      } else {
        setFeedback(data as FeedbackReport);
        setIsProcessing(false);
        setIsLoading(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    } catch {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchFeedback();
    intervalRef.current = window.setInterval(fetchFeedback, 3000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [sessionId]);

  // Stop polling once feedback arrives
  useEffect(() => {
    if (feedback && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [feedback]);

  return { feedback, isLoading, isProcessing, refresh: startPolling };
}
