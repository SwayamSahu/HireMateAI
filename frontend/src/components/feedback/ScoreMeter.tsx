import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface ScoreBarProps {
  label: string;
  score: number;
  maxScore?: number;
}

export function ScoreBar({ label, score, maxScore = 10 }: ScoreBarProps) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (barRef.current) {
      barRef.current.style.transition = 'width 800ms ease-out';
      barRef.current.style.width = `${(score / maxScore) * 100}%`;
    }
  }, [score, maxScore]);

  const pct = (score / maxScore) * 100;
  const color = pct >= 75 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-brand-red';

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="font-medium text-brand-dark">{label}</span>
        <span className={cn('font-bold', pct >= 75 ? 'text-green-600' : pct >= 50 ? 'text-yellow-600' : 'text-red-600')}>
          {score.toFixed(1)}/{maxScore}
        </span>
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          ref={barRef}
          className={cn('h-full rounded-full', color)}
          style={{ width: '0%' }}
        />
      </div>
    </div>
  );
}

interface AnimatedScoreProps {
  score: number;
  duration?: number;
}

export function AnimatedScore({ score, duration = 1500 }: AnimatedScoreProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (score === 0) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(score * eased));
      if (progress >= 1) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [score, duration]);

  return <>{count}</>;
}
