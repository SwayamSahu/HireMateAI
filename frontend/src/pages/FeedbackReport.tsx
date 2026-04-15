import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Share2, RotateCcw, BarChart3, X, Link2, Linkedin, ChevronDown, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useFeedback } from '@/hooks/useFeedback';
import { feedbackApi } from '@/api/feedback';
import { shareApi } from '@/api/share';
import { ScoreBar } from '@/components/feedback/ScoreMeter';
import { StrengthCard, ImprovementCard } from '@/components/feedback/FeedbackCard';
import { formatRole, formatInterviewType, formatLevel } from '@/lib/utils';
import Navbar from '@/components/layout/Navbar';

function AnimatedNumber({ target }: { target: number }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 1500;
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress >= 1) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [target]);

  return <>{val}</>;
}

function ShareModal({
  sessionId, onClose,
}: { sessionId: string; onClose: () => void }) {
  const [shareData, setShareData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    shareApi.generateShareCard(sessionId)
      .then(setShareData)
      .catch(() => toast.error('Failed to generate share link'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const copyLink = () => {
    if (shareData?.share_url) {
      navigator.clipboard.writeText(shareData.share_url);
      toast.success('Referral link copied!');
    }
  };

  const linkedInUrl = shareData
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareData.share_url)}`
    : '#';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-between items-start mb-6">
          <h2 className="text-xl font-bold text-brand-dark">Share Your Results</h2>
          <button onClick={onClose} aria-label="Close share modal" className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
          </div>
        ) : shareData ? (
          <>
            {/* Preview card */}
            <div className="bg-brand-dark rounded-xl p-5 text-white mb-6">
              <p className="text-xs text-gray-400 mb-1">
                {formatRole(shareData.role)} · {formatInterviewType(shareData.interview_type)}
              </p>
              <div className="text-4xl font-bold text-brand-red mb-1">
                {Math.round(shareData.overall_score ?? 0)}
                <span className="text-lg text-gray-400">/100</span>
              </div>
              <p className="text-gray-300 text-sm">Prepared with HireMate</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={copyLink}
                aria-label="Copy share link"
                className="flex-1 flex items-center justify-center gap-2 border border-border rounded-xl py-3 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <Link2 size={16} /> Copy Link
              </button>
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on LinkedIn"
                className="flex-1 flex items-center justify-center gap-2 bg-[#0A66C2] text-white rounded-xl py-3 text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Linkedin size={16} /> LinkedIn
              </a>
            </div>
          </>
        ) : (
          <p className="text-gray-500 text-sm">Failed to generate share link.</p>
        )}
      </div>
    </div>
  );
}

const FALLBACK_IMPROVEMENT = 'Feedback generation failed — please retry';

function isFallbackFeedback(fb: any): boolean {
  return (
    Array.isArray(fb?.improvements) &&
    fb.improvements.some((i: string) => i === FALLBACK_IMPROVEMENT)
  );
}

export default function FeedbackReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { feedback, isLoading, isProcessing, refresh } = useFeedback(id!);
  const [showShare, setShowShare] = useState(false);
  const [expandedQ, setExpandedQ] = useState<string | null>(null);
  const [showAllAnswer, setShowAllAnswer] = useState<Record<string, boolean>>({});
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    if (!id) return;
    setRegenerating(true);
    try {
      await feedbackApi.regenerateFeedback(id);
      toast.success('Regenerating feedback…');
      refresh();
    } catch {
      toast.error('Failed to start regeneration. Please try again.');
    } finally {
      setRegenerating(false);
    }
  };

  if (isLoading || isProcessing) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center text-white">
        <div className="w-16 h-16 border-4 border-brand-red/30 border-t-brand-red rounded-full animate-spin mb-6" />
        <h2 className="text-2xl font-bold mb-2">Analysing your responses...</h2>
        <p className="text-gray-400">This usually takes 10–20 seconds</p>
        <div className="w-64 h-2 bg-white/10 rounded-full mx-auto mt-6 overflow-hidden">
          <div className="h-full bg-brand-red rounded-full animate-pulse" style={{ width: '60%' }} />
        </div>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-gray-500">Feedback not found.</p>
      </div>
    );
  }

  const overallScore = feedback.overall_score ?? 0;

  return (
    <div className="min-h-screen bg-surface">
      <Navbar />

      {/* Hero */}
      <div className="bg-brand-dark text-white py-12">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            {feedback.role && (
              <span className="text-xs font-semibold uppercase tracking-wider bg-brand-red/20 text-brand-red border border-brand-red/30 px-3 py-1 rounded-full">
                {formatRole(feedback.role)}
              </span>
            )}
            {feedback.level && (
              <span className="text-xs bg-white/10 text-gray-300 px-3 py-1 rounded-full">
                {formatLevel(feedback.level)}
              </span>
            )}
          </div>
          <div className="text-7xl font-bold text-brand-red mb-2">
            <AnimatedNumber target={overallScore} />
            <span className="text-3xl text-gray-400">/100</span>
          </div>
          <p className="text-gray-400">Overall Interview Score</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Fallback / generation-failed banner */}
        {feedback && isFallbackFeedback(feedback) && (
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
            <p className="text-sm text-amber-800">
              AI feedback generation failed during this session. Regenerate to get real feedback.
            </p>
            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="ml-4 flex items-center gap-2 bg-brand-red text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors shrink-0"
            >
              <RefreshCw size={14} className={regenerating ? 'animate-spin' : ''} />
              {regenerating ? 'Starting…' : 'Regenerate'}
            </button>
          </div>
        )}

        {/* Four score bars */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm space-y-4">
          <h2 className="font-semibold text-brand-dark mb-4">Performance Breakdown</h2>
          <ScoreBar label="Clarity" score={feedback.clarity_score ?? 5} />
          <ScoreBar label="Depth" score={feedback.depth_score ?? 5} />
          <ScoreBar label="Structure" score={feedback.structure_score ?? 5} />
          <ScoreBar label="Relevance" score={feedback.relevance_score ?? 5} />
        </div>

        {/* Key tip */}
        {feedback.key_tip && (
          <div className="border-l-4 border-brand-red bg-red-50 rounded-xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-red mb-1">Your #1 Priority</p>
            <p className="text-brand-dark">{feedback.key_tip}</p>
          </div>
        )}

        {/* Strengths */}
        {feedback.strengths && feedback.strengths.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-brand-dark">What You Did Well</h2>
            {feedback.strengths.map((s, i) => (
              <StrengthCard key={i} text={s} />
            ))}
          </div>
        )}

        {/* Improvements */}
        {feedback.improvements && feedback.improvements.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-brand-dark">Areas to Improve</h2>
            {feedback.improvements.map((imp, i) => (
              <ImprovementCard key={i} text={imp} />
            ))}
          </div>
        )}

        {/* Per-question accordion */}
        {feedback.per_question && feedback.per_question.length > 0 && (
          <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-brand-dark">Question-by-Question</h2>
            </div>
            {feedback.per_question.map((pq, i) => (
              <div key={pq.question_id} className="border-b border-border last:border-0">
                <button
                  onClick={() => setExpandedQ(expandedQ === pq.question_id ? null : pq.question_id)}
                  aria-label={`Toggle question ${i + 1} feedback`}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors text-left"
                >
                  <div>
                    <span className="font-medium text-brand-dark">Q{i + 1}</span>
                    <span className="text-gray-400 text-sm ml-3">
                      Score: <span className={`font-bold ${pq.score >= 7 ? 'text-green-600' : pq.score >= 5 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {pq.score.toFixed(1)}/10
                      </span>
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform ${expandedQ === pq.question_id ? 'rotate-180' : ''}`}
                  />
                </button>

                {expandedQ === pq.question_id && (
                  <div className="px-6 pb-5 space-y-3 bg-gray-50">
                    {pq.question_text && (
                      <p className="text-sm font-medium text-brand-dark bg-white border border-border rounded-xl p-3">
                        {pq.question_text}
                      </p>
                    )}
                    {pq.answer_text && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1 uppercase font-semibold tracking-wide">Your Answer</p>
                        <p className="text-sm text-gray-700 bg-white border border-border rounded-xl p-3">
                          {showAllAnswer[pq.question_id]
                            ? pq.answer_text
                            : pq.answer_text.slice(0, 200)}
                          {pq.answer_text.length > 200 && (
                            <button
                              onClick={() => setShowAllAnswer((s) => ({ ...s, [pq.question_id]: !s[pq.question_id] }))}
                              className="text-brand-red ml-1 text-xs hover:underline"
                            >
                              {showAllAnswer[pq.question_id] ? 'show less' : 'show more'}
                            </button>
                          )}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-500 mb-1 uppercase font-semibold tracking-wide">AI Feedback</p>
                      <p className="text-sm text-gray-700">{pq.comment}</p>
                    </div>
                    {pq.missed_elements && pq.missed_elements.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {pq.missed_elements.map((el, j) => (
                          <span key={j} className="text-xs bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-full">
                            {el}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Action bar */}
        <div className="sticky bottom-0 bg-white border-t border-border py-4 -mx-4 px-4 flex flex-col sm:flex-row gap-3">
          <Link
            to="/session/setup"
            className="flex-1 flex items-center justify-center gap-2 border border-brand-red text-brand-red py-3 rounded-xl font-medium hover:bg-red-50 transition-colors"
          >
            <RotateCcw size={16} /> Practice Again
          </Link>
          <Link
            to="/benchmark"
            className="flex-1 flex items-center justify-center gap-2 border border-border text-brand-dark py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors"
          >
            <BarChart3 size={16} /> View Benchmark
          </Link>
          <button
            onClick={() => setShowShare(true)}
            aria-label="Share results"
            className="flex-1 flex items-center justify-center gap-2 bg-brand-red text-white py-3 rounded-xl font-medium hover:bg-red-600 transition-colors"
          >
            <Share2 size={16} /> Share Results
          </button>
        </div>
      </div>

      {showShare && <ShareModal sessionId={id!} onClose={() => setShowShare(false)} />}
    </div>
  );
}
