import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle } from 'lucide-react';
import { shareApi } from '@/api/share';
import { formatRole, formatInterviewType, formatLevel } from '@/lib/utils';

export default function PublicShareCard() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-share', token],
    queryFn: () => shareApi.getPublicShareCard(token!),
    enabled: !!token,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white text-center px-4">
        <div>
          <h1 className="text-2xl font-bold mb-3">Share card not found</h1>
          <p className="text-gray-400 mb-6">This share link may have expired or doesn't exist.</p>
          <Link to="/" className="text-brand-red hover:underline">
            ← Go to HireMate
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="bg-brand-dark p-6 text-white text-center">
            <p className="text-sm text-brand-dark mb-2 text-white opacity-60">
              Hire<span className="text-brand-red font-bold">Mate</span> · Mock Interview Score
            </p>
            <div className="text-6xl font-bold text-brand-red mt-2">
              {Math.round(data.overall_score ?? 0)}
              <span className="text-2xl text-gray-400">/100</span>
            </div>
          </div>

          {/* Body */}
          <div className="p-6">
            <p className="text-lg font-semibold text-brand-dark mb-1">{data.candidate_name}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {data.role && (
                <span className="text-xs bg-red-50 text-brand-red border border-red-100 px-2 py-1 rounded-full font-medium">
                  {formatRole(data.role)}
                </span>
              )}
              {data.level && (
                <span className="text-xs bg-surface text-gray-600 px-2 py-1 rounded-full">
                  {formatLevel(data.level)}
                </span>
              )}
              {data.interview_type && (
                <span className="text-xs bg-surface text-gray-600 px-2 py-1 rounded-full">
                  {formatInterviewType(data.interview_type)}
                </span>
              )}
            </div>

            {data.strengths && data.strengths.length > 0 && (
              <div className="space-y-2 mb-5">
                {data.strengths.slice(0, 3).map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-green-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-700">{s}</p>
                  </div>
                ))}
              </div>
            )}

            <Link
              to="/register"
              className="block w-full text-center bg-brand-red text-white py-3 rounded-xl font-medium hover:bg-red-600 transition-colors text-sm"
            >
              Practice with HireMate — Free →
            </Link>
          </div>
        </div>

        <p className="text-center text-gray-600 text-xs mt-4">
          Know exactly where you stand before your next interview
        </p>
      </div>
    </div>
  );
}
