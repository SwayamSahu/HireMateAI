import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { X, AlertTriangle, CheckCircle } from 'lucide-react';
import QuestionCard from '@/components/interview/QuestionCard';
import AnswerInput from '@/components/interview/AnswerInput';
import Timer from '@/components/interview/Timer';
import { useInterview } from '@/hooks/useInterview';
import { useSessionStore } from '@/store/sessionStore';
import { cn } from '@/lib/utils';

export default function Interview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sessionStore = useSessionStore();

  const {
    sessionId, currentQuestion, questionNumber, totalQuestions,
    isFollowUp, followUpText, isSubmitting, isComplete, error,
    interviewType, submitAnswer,
  } = useInterview(id!);

  const [answer, setAnswer] = useState('');
  const [timeTaken, setTimeTaken] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const draftKey = `hiremate_draft_${sessionId}_q${questionNumber}`;

  // Load draft from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(draftKey);
    if (saved) setAnswer(saved);
    else setAnswer('');
  }, [draftKey]);

  // Auto-save draft every 3s
  useEffect(() => {
    if (!answer) return;
    const timer = setTimeout(() => {
      localStorage.setItem(draftKey, answer);
    }, 3000);
    return () => clearTimeout(timer);
  }, [answer, draftKey]);

  const handleSubmit = async () => {
    if (answer.trim().length < 10) return;
    localStorage.removeItem(draftKey);
    await submitAnswer(answer.trim(), timeTaken);
    if (!isFollowUp) setAnswer('');
    setTimeTaken(0);
  };

  if (isComplete) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center text-white">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Great work!</h1>
          <p className="text-gray-300 text-lg mb-4">Analysing your responses...</p>
          <div className="w-64 h-2 bg-white/20 rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-brand-red rounded-full animate-[progress_3s_ease-in-out_forwards]" style={{ width: '100%', animation: 'none', transition: 'width 3s ease-in-out' }} />
          </div>
          <p className="text-gray-400 text-sm mt-4">Redirecting to your feedback report...</p>
        </div>
      </div>
    );
  }

  const progressPct = totalQuestions > 0 ? ((questionNumber - 1) / totalQuestions) * 100 : 0;

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Top bar */}
      <div className="bg-white border-b border-border sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="font-bold text-brand-dark">
            Hire<span className="text-brand-red">Mate</span>
          </span>

          <div className="flex items-center gap-4">
            {/* Progress dots */}
            <div className="hidden sm:flex items-center gap-1.5">
              {Array.from({ length: totalQuestions }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    'w-2 h-2 rounded-full transition-colors',
                    i < questionNumber - 1
                      ? 'bg-green-500'
                      : i === questionNumber - 1
                      ? 'bg-brand-red'
                      : 'bg-gray-200'
                  )}
                />
              ))}
            </div>
            <span className="text-sm text-gray-500">Q{questionNumber}/{totalQuestions}</span>
            <Timer running={!isSubmitting && !isComplete} onTick={setTimeTaken} />
            <button
              onClick={() => setShowExitConfirm(true)}
              aria-label="Exit interview"
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-brand-red transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        {currentQuestion ? (
          <>
            <QuestionCard
              questionText={currentQuestion.question_text}
              questionNumber={questionNumber}
              totalQuestions={totalQuestions}
              interviewType={interviewType || undefined}
              isFollowUp={isFollowUp}
              followUpText={followUpText || undefined}
            />

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-700 text-sm">{error}</p>
                  <button
                    onClick={handleSubmit}
                    className="text-brand-red text-sm font-medium hover:underline mt-1"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            <AnswerInput
              value={answer}
              onChange={setAnswer}
              isFollowUp={isFollowUp}
              disabled={isSubmitting}
              draftKey={draftKey}
            />

            {/* Submit button */}
            <button
              onClick={handleSubmit}
              disabled={answer.trim().length < 10 || isSubmitting}
              aria-label="Submit answer"
              className="w-full bg-brand-red text-white py-4 rounded-xl font-semibold text-base hover:bg-red-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Analysing...
                </>
              ) : (
                isFollowUp ? 'Submit Follow-up' : 'Submit Answer'
              )}
            </button>
            <p className="text-xs text-center text-gray-400">
              Minimum 10 characters · Draft auto-saved
            </p>
          </>
        ) : (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading your session...</p>
          </div>
        )}
      </main>

      {/* Exit confirm dialog */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-brand-dark text-lg mb-2">Exit interview?</h3>
            <p className="text-gray-600 text-sm mb-5">
              Your progress is saved. You can resume this session from the dashboard.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                aria-label="Continue interview"
                className="flex-1 border border-border py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50"
              >
                Keep Going
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                aria-label="Exit to dashboard"
                className="flex-1 bg-brand-red text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-600"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
