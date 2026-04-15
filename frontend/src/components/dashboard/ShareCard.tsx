import { useState } from 'react';
import { Link2, Linkedin, X } from 'lucide-react';
import { toast } from 'sonner';
import { shareApi } from '@/api/share';
import { formatRole, formatInterviewType } from '@/lib/utils';

interface ShareCardProps {
  sessionId: string;
  onClose: () => void;
}

export default function ShareCard({ sessionId, onClose }: ShareCardProps) {
  const [shareData, setShareData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const data = await shareApi.generateShareCard(sessionId);
      setShareData(data);
      setGenerated(true);
    } catch {
      toast.error('Failed to generate share card');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    if (shareData?.share_url) {
      navigator.clipboard.writeText(shareData.share_url);
      toast.success('Referral link copied!');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-brand-dark">Share Your Results</h2>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {!generated ? (
          <button
            onClick={generate}
            disabled={loading}
            className="w-full bg-brand-red text-white py-3 rounded-xl font-medium hover:bg-red-600 transition-colors disabled:opacity-60"
          >
            {loading ? 'Generating...' : 'Generate Share Card'}
          </button>
        ) : shareData ? (
          <>
            <div className="bg-brand-dark rounded-xl p-5 text-white mb-4">
              <p className="text-xs text-gray-400 mb-1">
                {shareData.role && formatRole(shareData.role)}
                {shareData.interview_type && ` · ${formatInterviewType(shareData.interview_type)}`}
              </p>
              <div className="text-4xl font-bold text-brand-red">
                {Math.round(shareData.overall_score ?? 0)}
                <span className="text-lg text-gray-400">/100</span>
              </div>
              <p className="text-gray-400 text-sm mt-1">Prepared with HireMate</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={copyLink}
                aria-label="Copy share link"
                className="flex-1 flex items-center justify-center gap-2 border border-border rounded-xl py-3 text-sm font-medium hover:bg-gray-50"
              >
                <Link2 size={16} /> Copy Link
              </button>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareData.share_url)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on LinkedIn"
                className="flex-1 flex items-center justify-center gap-2 bg-[#0A66C2] text-white rounded-xl py-3 text-sm font-medium hover:bg-blue-700"
              >
                <Linkedin size={16} /> LinkedIn
              </a>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
