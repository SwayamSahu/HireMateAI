import { cn } from '@/lib/utils';

interface QuestionCardProps {
  questionText: string;
  questionNumber: number;
  totalQuestions: number;
  interviewType?: string;
  isFollowUp?: boolean;
  followUpText?: string;
}

export default function QuestionCard({
  questionText,
  questionNumber,
  totalQuestions,
  interviewType,
  isFollowUp,
  followUpText,
}: QuestionCardProps) {
  return (
    <div className="space-y-4">
      {isFollowUp && followUpText && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 animate-slide-down">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Follow-up</p>
          <p className="text-blue-900 font-medium">{followUpText}</p>
        </div>
      )}
      <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          {interviewType && (
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-red bg-red-50 px-2 py-0.5 rounded-full">
              {interviewType.replace('_', ' ')}
            </span>
          )}
          <span className="text-xs text-gray-400 ml-auto">
            Question {questionNumber} of {totalQuestions}
          </span>
        </div>
        <p className="text-lg text-brand-dark leading-relaxed font-medium">{questionText}</p>
      </div>
    </div>
  );
}
