import { CheckCircle, AlertCircle } from 'lucide-react';

export function StrengthCard({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 bg-green-50 border border-green-100 rounded-xl p-4">
      <CheckCircle size={18} className="text-green-600 shrink-0 mt-0.5" />
      <p className="text-green-900 text-sm">{text}</p>
    </div>
  );
}

export function ImprovementCard({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 bg-orange-50 border border-orange-100 rounded-xl p-4">
      <AlertCircle size={18} className="text-orange-600 shrink-0 mt-0.5" />
      <p className="text-orange-900 text-sm">{text}</p>
    </div>
  );
}
