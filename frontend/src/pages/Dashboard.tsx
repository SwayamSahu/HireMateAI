import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Calendar, Flame, Target, Play, AlertCircle } from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import { dashboardApi } from '@/api/dashboard';
import { useAuthStore } from '@/store/authStore';
import { formatRole, formatInterviewType, formatDate, getScoreColor } from '@/lib/utils';
import type { DashboardStats } from '@/types';

function KpiCard({
  label, value, sub, icon: Icon, color = 'text-brand-red',
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-border shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className={`text-3xl font-bold ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
          <Icon size={20} className="text-brand-red" />
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl p-6 border border-border animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-24 mb-3" />
      <div className="h-8 bg-gray-200 rounded w-16" />
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.getStats,
  });

  const { data: recent, isLoading: recentLoading } = useQuery({
    queryKey: ['dashboard-recent'],
    queryFn: dashboardApi.getRecent,
  });

  const firstName = user?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  return (
    <PageWrapper>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-dark">Hi, {firstName} 👋</h1>
            <p className="text-gray-600 mt-1">Keep practising — your next interview is closer than you think.</p>
          </div>
          <button
            onClick={() => navigate('/session/setup')}
            aria-label="Start new practice session"
            className="hidden sm:flex items-center gap-2 bg-brand-red text-white px-5 py-2.5 rounded-xl font-medium hover:bg-red-600 transition-colors"
          >
            <Play size={16} /> Start Practice
          </button>
        </div>

        {/* Interview countdown */}
        {stats?.days_until_interview !== null && stats?.days_until_interview !== undefined && stats.days_until_interview <= 7 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-center gap-3">
            <AlertCircle size={20} className="text-amber-600 shrink-0" />
            <p className="text-amber-800 font-medium">
              Your interview is in <strong>{stats.days_until_interview}</strong> day{stats.days_until_interview !== 1 ? 's' : ''}!
              {' '}<Link to="/session/setup" className="underline hover:no-underline">Start a practice session</Link>
            </p>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            <>
              <KpiCard
                label="Total Sessions"
                value={stats?.total_sessions ?? 0}
                icon={Play}
              />
              <KpiCard
                label="Avg Score"
                value={stats?.average_score ? `${stats.average_score}` : '—'}
                sub="out of 100"
                icon={Target}
              />
              <KpiCard
                label="Best Score"
                value={stats?.best_score ? `${stats.best_score}` : '—'}
                icon={Trophy}
              />
              <KpiCard
                label="Streak"
                value={`${stats?.current_streak_days ?? 0} days`}
                icon={Flame}
                color="text-amber-500"
              />
            </>
          )}
        </div>

        {/* Sessions remaining pill */}
        {stats && stats.plan === 'free' && (
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
            stats.sessions_remaining === 0
              ? 'bg-red-100 text-red-700'
              : stats.sessions_remaining === 1
              ? 'bg-amber-100 text-amber-700'
              : 'bg-green-100 text-green-700'
          }`}>
            {stats.sessions_remaining === 0 ? (
              <>No sessions remaining this month — <Link to="/session/setup" className="underline">Upgrade to Pro</Link></>
            ) : (
              <>{stats.sessions_remaining} free session{stats.sessions_remaining !== 1 ? 's' : ''} remaining this month</>
            )}
          </div>
        )}

        {/* Recent sessions */}
        <div className="bg-white rounded-2xl border border-border shadow-sm">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-brand-dark">Recent Sessions</h2>
            <Link to="/session/setup" className="text-brand-red text-sm hover:underline">
              + New Session
            </Link>
          </div>

          {recentLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !recent || recent.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Play size={32} className="text-brand-red" />
              </div>
              <h3 className="text-lg font-semibold text-brand-dark mb-2">Start your first session</h3>
              <p className="text-gray-600 mb-6">Practice with AI-powered mock interviews tailored to your role.</p>
              <button
                onClick={() => navigate('/session/setup')}
                aria-label="Start first practice session"
                className="bg-brand-red text-white px-6 py-3 rounded-xl font-medium hover:bg-red-600 transition-colors"
              >
                Start Practice
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider">
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Score</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recent.map((s: any) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-600">{formatDate(s.started_at)}</td>
                      <td className="px-6 py-4 text-sm font-medium text-brand-dark">{formatRole(s.role)}</td>
                      <td className="px-6 py-4">
                        <span className="text-xs bg-surface px-2 py-1 rounded-full text-gray-600">
                          {s.interview_type ? formatInterviewType(s.interview_type) : '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {s.overall_score ? (
                          <span className={`font-bold ${getScoreColor(s.overall_score)}`}>
                            {s.overall_score.toFixed(0)}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          s.status === 'completed'
                            ? 'bg-green-100 text-green-700'
                            : s.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {s.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {s.has_feedback ? (
                          <Link
                            to={`/feedback/${s.id}`}
                            className="text-brand-red text-sm hover:underline"
                          >
                            View Feedback
                          </Link>
                        ) : s.status === 'in_progress' ? (
                          <Link
                            to={`/interview/${s.id}`}
                            className="text-accent-blue text-sm hover:underline"
                          >
                            Resume
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
