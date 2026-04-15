import { useQuery } from '@tanstack/react-query';
import { benchmarkApi } from '@/api/benchmark';

export function useBenchmark() {
  const historyQuery = useQuery({
    queryKey: ['benchmark-history'],
    queryFn: benchmarkApi.getMyHistory,
  });

  const percentileQuery = useQuery({
    queryKey: ['benchmark-percentile'],
    queryFn: benchmarkApi.getMyPercentile,
  });

  const leaderboardQuery = useQuery({
    queryKey: ['benchmark-leaderboard'],
    queryFn: benchmarkApi.getLeaderboard,
  });

  return {
    history: historyQuery.data?.scores || [],
    latestPercentile: percentileQuery.data?.percentile ?? 50,
    latestScore: percentileQuery.data?.overall_score ?? null,
    peerCount: percentileQuery.data?.peer_count ?? 0,
    role: percentileQuery.data?.role ?? '',
    leaderboard: leaderboardQuery.data?.leaderboard || [],
    isLoading: historyQuery.isLoading || percentileQuery.isLoading,
  };
}
