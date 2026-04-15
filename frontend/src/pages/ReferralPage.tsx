import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link2, Gift, Users, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import PageWrapper from '@/components/layout/PageWrapper';
import { referralApi } from '@/api/referral';
import { useAuthStore } from '@/store/authStore';

export default function ReferralPage() {
  const user = useAuthStore((s) => s.user);
  const [inviteEmail, setInviteEmail] = useState('');
  const [sending, setSending] = useState(false);

  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['referral-stats'],
    queryFn: referralApi.getStats,
  });

  const { data: listData } = useQuery({
    queryKey: ['referral-list'],
    queryFn: () => referralApi.listReferrals(),
  });

  const copyLink = () => {
    if (stats?.referral_link) {
      navigator.clipboard.writeText(stats.referral_link);
      toast.success('Referral link copied!');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await referralApi.logInvite(inviteEmail || undefined);
      toast.success('Invite logged!');
      setInviteEmail('');
      refetchStats();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const referrals = listData?.data || [];

  return (
    <PageWrapper>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Referrals</h1>
          <p className="text-gray-600 mt-1">
            Invite friends and earn bonus practice sessions.
          </p>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Invited', value: stats?.total_invited ?? 0, icon: Users },
            { label: 'Signed Up', value: stats?.total_signed_up ?? 0, icon: CheckCircle },
            { label: 'Rewards', value: stats?.rewards_earned ?? 0, icon: Gift },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-border p-4 text-center shadow-sm">
              <s.icon size={20} className="text-brand-red mx-auto mb-2" />
              <p className="text-2xl font-bold text-brand-dark">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Referral link */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
          <h2 className="font-semibold text-brand-dark mb-3">Your Referral Link</h2>
          <div className="flex items-center gap-2 bg-surface rounded-xl px-4 py-3 border border-border mb-3">
            <span className="flex-1 text-sm text-gray-600 truncate font-mono">
              {stats?.referral_link || `Loading...`}
            </span>
          </div>
          <button
            onClick={copyLink}
            aria-label="Copy referral link"
            className="w-full flex items-center justify-center gap-2 bg-brand-red text-white py-3 rounded-xl font-medium hover:bg-red-600 transition-colors"
          >
            <Link2 size={16} /> Copy Link
          </button>
          <p className="text-xs text-gray-500 mt-3 text-center">
            When someone signs up using your link, you both earn 2 bonus sessions.
          </p>
        </div>

        {/* Invite by email */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
          <h2 className="font-semibold text-brand-dark mb-3">Invite by Email</h2>
          <form onSubmit={handleInvite} className="flex gap-3">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="friend@example.com"
              className="flex-1 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
            />
            <button
              type="submit"
              disabled={sending}
              aria-label="Send invite"
              className="bg-brand-dark text-white px-5 py-3 rounded-xl font-medium hover:bg-brand-navy transition-colors disabled:opacity-60"
            >
              {sending ? '...' : 'Send'}
            </button>
          </form>
        </div>

        {/* Referral list */}
        {referrals.length > 0 ? (
          <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-brand-dark">Your Referrals</h2>
            </div>
            <div className="divide-y divide-border">
              {referrals.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-medium text-brand-dark">
                      {r.referred_email || 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    r.status === 'converted'
                      ? 'bg-green-100 text-green-700'
                      : r.status === 'signed_up'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-border p-8 text-center shadow-sm">
            <div className="text-4xl mb-3">🤝</div>
            <h3 className="font-semibold text-brand-dark mb-1">No referrals yet</h3>
            <p className="text-sm text-gray-500">Share your link above to start earning bonus sessions!</p>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
