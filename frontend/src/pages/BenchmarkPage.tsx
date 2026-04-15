import { Link } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import PageWrapper from '@/components/layout/PageWrapper';
import PercentileRing from '@/components/benchmark/PercentileRing';
import { useBenchmark } from '@/hooks/useBenchmark';
import { useAuthStore } from '@/store/authStore';
import { formatRole } from '@/lib/utils';
import { cn } from '@/lib/utils';

export default function BenchmarkPage() {
  const { history, latestPercentile, latestScore, peerCount, role, leaderboard, isLoading } = useBenchmark();
  const user = useAuthStore((s) => s.user);
  const isPro = user?.plan === 'pro' || user?.plan === 'premium';

  const chartData = history.map((s) => ({
    date: s.snapshot_date,
    score: s.overall_score,
  })).reverse();

  if (isLoading) {
    return (
      <PageWrapper>
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-48 bg-gray-200 rounded-2xl" />
          <div className="h-64 bg-gray-200 rounded-2xl" />
        </div>
      </PageWrapper>
    );
  }

  if (history.length === 0) {
    return (
      <PageWrapper>
        <div className="max-w-4xl mx-auto text-center py-20">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">📊</span>
          </div>
          <h2 className="text-2xl font-bold text-brand-dark mb-3">No benchmark data yet</h2>
          <p className="text-gray-600 mb-6">Complete a session to see how you compare to other candidates.</p>
          <Link
            to="/session/setup"
            className="inline-block bg-brand-red text-white px-6 py-3 rounded-xl font-medium hover:bg-red-600 transition-colors"
          >
            Start Practice
          </Link>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-brand-dark">Benchmark</h1>

        {/* Hero */}
        <div className="bg-brand-dark text-white rounded-2xl p-8 flex flex-col sm:flex-row items-center gap-8">
          <PercentileRing percentile={latestPercentile} />
          <div>
            <p className="text-3xl font-bold mb-1">
              {Math.round(latestPercentile)}th Percentile
            </p>
            <p className="text-gray-300">
              You scored better than {Math.round(latestPercentile)}% of{' '}
              <strong className="text-white">{formatRole(role)}</strong> candidates this month
            </p>
            <p className="text-gray-400 text-sm mt-2">
              Based on {peerCount} candidate{peerCount !== 1 ? 's' : ''}
            </p>
            {latestScore !== null && (
              <p className="text-brand-red font-bold text-xl mt-3">
                Latest Score: {Math.round(latestScore)}/100
              </p>
            )}
          </div>
        </div>

        {/* Score history chart */}
        {chartData.length > 0 && (
          <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
            <h2 className="font-semibold text-brand-dark mb-4">Score History</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }}
                />
                <ReferenceLine y={70} stroke="#9CA3AF" strokeDasharray="4 4" label={{ value: 'Target', position: 'right', fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#E8442A"
                  strokeWidth={2.5}
                  dot={{ fill: '#E8442A', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Leaderboard */}
        <div className={cn('bg-white rounded-2xl border border-border shadow-sm overflow-hidden', !isPro && 'relative')}>
          <div className="px-6 py-4 border-b border-border">
            <h2 className="font-semibold text-brand-dark">
              Top Candidates — {formatRole(role)} (this month)
            </h2>
          </div>

          <div className={!isPro ? 'filter blur-sm pointer-events-none' : ''}>
            {leaderboard.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No data yet for this period.</div>
            ) : (
              <div className="divide-y divide-border">
                {leaderboard.map((entry: any) => (
                  <div
                    key={entry.rank}
                    className={cn(
                      'flex items-center justify-between px-6 py-4',
                      entry.is_current_user && 'bg-red-50'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold',
                        entry.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                        entry.rank === 2 ? 'bg-gray-100 text-gray-600' :
                        entry.rank === 3 ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-50 text-gray-500'
                      )}>
                        {entry.rank}
                      </span>
                      <span className={cn('font-medium', entry.is_current_user ? 'text-brand-red' : 'text-brand-dark')}>
                        {entry.display_name}
                        {entry.is_current_user && ' (you)'}
                      </span>
                    </div>
                    <span className="font-bold text-brand-dark">{entry.overall_score}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {!isPro && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-brand-dark font-semibold mb-3">Unlock with Pro</p>
                <Link
                  to="/session/setup"
                  className="bg-brand-red text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-red-600 transition-colors"
                >
                  Upgrade to Pro →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
