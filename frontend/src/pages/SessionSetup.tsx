import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Code, BarChart2, TrendingUp, Play, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import PageWrapper from '@/components/layout/PageWrapper';
import { sessionsApi } from '@/api/sessions';
import { plansApi } from '@/api/plans';
import { useSessionStore } from '@/store/sessionStore';
import { useAuthStore } from '@/store/authStore';
import { cn, formatRole, formatInterviewType, formatLevel } from '@/lib/utils';

const ROLE_ICONS: Record<string, React.ElementType> = {
  product_manager: Briefcase,
  software_engineer: Code,
  data_analyst: BarChart2,
  business_analyst: TrendingUp,
};

const ROLES = [
  { value: 'product_manager', label: 'Product Manager' },
  { value: 'software_engineer', label: 'Software Engineer' },
  { value: 'data_analyst', label: 'Data Analyst' },
  { value: 'business_analyst', label: 'Business Analyst' },
];

const TYPES = ['behavioral', 'technical', 'product_sense', 'mixed'];
const LEVELS = ['entry', 'mid', 'senior'];
const COUNTS = [3, 5, 7];

function PaywallModal({ onClose, onUpgrade }: { onClose: () => void; onUpgrade: () => void }) {
  const [upgrading, setUpgrading] = useState(false);

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      await plansApi.upgradePlan('pro');
      toast.success("You're now on Pro! 🚀");
      onUpgrade();
    } catch {
      toast.error('Upgrade failed. Try again.');
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-brand-dark">You've reached your limit</h2>
          <button onClick={onClose} aria-label="Close modal" className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <p className="text-gray-600 mb-6">
          You've used all 5 free sessions this month. Upgrade to Pro for unlimited practice.
        </p>
        <div className="bg-brand-dark rounded-xl p-5 text-white mb-6">
          <div className="flex justify-between items-baseline mb-3">
            <span className="font-bold text-lg">Pro Plan</span>
            <span className="text-2xl font-bold">₹499<span className="text-gray-300 text-sm">/mo</span></span>
          </div>
          {['Unlimited sessions', 'All 4 roles', 'Detailed AI feedback', 'Benchmark & ranking'].map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-gray-300 mt-2">
              <Check size={14} className="text-brand-red" /> {f}
            </div>
          ))}
        </div>
        <button
          onClick={handleUpgrade}
          disabled={upgrading}
          aria-label="Upgrade to Pro"
          className="w-full bg-brand-red text-white py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors disabled:opacity-60"
        >
          {upgrading ? 'Upgrading...' : 'Upgrade to Pro →'}
        </button>
      </div>
    </div>
  );
}

export default function SessionSetup() {
  const navigate = useNavigate();
  const { setSession } = useSessionStore();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [role, setRole] = useState('product_manager');
  const [type, setType] = useState('behavioral');
  const [level, setLevel] = useState('entry');
  const [count, setCount] = useState(5);
  const [starting, setStarting] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  const { data: usage, refetch: refetchUsage } = useQuery({
    queryKey: ['plan-usage'],
    queryFn: plansApi.getUsage,
  });

  const handleStart = async () => {
    // Pre-check client-side
    if (usage && usage.limit !== -1 && usage.sessions_used_this_month >= usage.limit) {
      setShowPaywall(true);
      return;
    }

    setStarting(true);
    try {
      const res = await sessionsApi.startSession({
        role,
        level,
        interview_type: type,
        total_questions: count,
      });

      setSession({
        sessionId: res.session_id,
        currentQuestion: res.first_question,
        questionNumber: res.question_number,
        totalQuestions: res.total_questions,
        role,
        level,
        interviewType: type,
      });

      navigate(`/interview/${res.session_id}`);
    } catch (err: any) {
      const code = err.response?.data?.detail?.code;
      if (code === 'SESSION_LIMIT_EXCEEDED') {
        setShowPaywall(true);
      } else {
        toast.error(err.response?.data?.detail?.message || 'Failed to start session');
      }
    } finally {
      setStarting(false);
    }
  };

  const handleUpgradeSuccess = async () => {
    await refetchUsage();
    setShowPaywall(false);
    // Refresh user plan
    try {
      const { authApi } = await import('@/api/auth');
      const updatedUser = await authApi.getMe();
      setUser(updatedUser);
    } catch {}
  };

  const durationEst = count * 3;

  return (
    <PageWrapper>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-brand-dark">Set Up Your Interview</h1>
          <p className="text-gray-600 mt-1">Customise your practice session below.</p>
        </div>

        <div className="bg-white rounded-2xl border border-border shadow-sm p-6 space-y-8">
          {/* Role selection */}
          <div>
            <h2 className="font-semibold text-brand-dark mb-3">Role</h2>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map((r) => {
                const Icon = ROLE_ICONS[r.value];
                const selected = role === r.value;
                return (
                  <button
                    key={r.value}
                    onClick={() => setRole(r.value)}
                    aria-label={`Select ${r.label}`}
                    className={cn(
                      'flex items-center gap-3 p-4 rounded-xl border text-left transition-all',
                      'hover:scale-[1.02] hover:shadow-sm',
                      selected
                        ? 'border-brand-red bg-red-50 text-brand-red'
                        : 'border-border bg-white text-gray-700 hover:border-gray-300'
                    )}
                  >
                    <Icon size={20} />
                    <span className="font-medium text-sm">{r.label}</span>
                    {selected && <Check size={16} className="ml-auto text-brand-red" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interview type */}
          <div>
            <h2 className="font-semibold text-brand-dark mb-3">Interview Type</h2>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  aria-label={`Select ${formatInterviewType(t)}`}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-medium border transition-colors',
                    type === t
                      ? 'bg-brand-red border-brand-red text-white'
                      : 'border-border text-gray-600 hover:border-gray-400'
                  )}
                >
                  {formatInterviewType(t)}
                </button>
              ))}
            </div>
          </div>

          {/* Level */}
          <div>
            <h2 className="font-semibold text-brand-dark mb-3">Level</h2>
            <div className="flex gap-2">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  aria-label={`Select ${formatLevel(l)}`}
                  className={cn(
                    'flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors',
                    level === l
                      ? 'bg-brand-red border-brand-red text-white'
                      : 'border-border text-gray-600 hover:border-gray-400'
                  )}
                >
                  {formatLevel(l)}
                </button>
              ))}
            </div>
          </div>

          {/* Question count */}
          <div>
            <h2 className="font-semibold text-brand-dark mb-3">Number of Questions</h2>
            <div className="flex gap-2">
              {COUNTS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCount(c)}
                  aria-label={`${c} questions`}
                  className={cn(
                    'w-16 py-2.5 rounded-xl text-sm font-medium border transition-colors',
                    count === c
                      ? 'bg-brand-red border-brand-red text-white'
                      : 'border-border text-gray-600 hover:border-gray-400'
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-surface rounded-xl p-4 text-sm text-gray-600">
            <span className="font-medium text-brand-dark">
              {formatRole(role)} · {formatInterviewType(type)} · {formatLevel(level)} · {count} questions · ~{durationEst} min
            </span>
          </div>

          {/* Sessions remaining */}
          {usage && usage.limit !== -1 && (
            <p className="text-sm text-gray-500">
              {usage.remaining} session{usage.remaining !== 1 ? 's' : ''} remaining this month on your {usage.plan} plan
            </p>
          )}

          <button
            onClick={handleStart}
            disabled={starting}
            aria-label="Start interview session"
            className="w-full bg-brand-red text-white py-4 rounded-xl font-semibold text-lg hover:bg-red-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {starting ? (
              <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Play size={20} /> Start Interview
              </>
            )}
          </button>
        </div>
      </div>

      {showPaywall && (
        <PaywallModal
          onClose={() => setShowPaywall(false)}
          onUpgrade={handleUpgradeSuccess}
        />
      )}
    </PageWrapper>
  );
}
