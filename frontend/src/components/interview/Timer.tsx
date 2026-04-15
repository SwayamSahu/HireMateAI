import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimerProps {
  running?: boolean;
  onTick?: (seconds: number) => void;
}

export default function Timer({ running = true, onTick }: TimerProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setSeconds((s) => {
        const next = s + 1;
        onTick?.(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-1.5 text-sm text-gray-400">
      <Clock size={14} />
      <span className="font-mono">{display}</span>
    </div>
  );
}
