import { useEffect, useRef } from 'react';

interface PercentileRingProps {
  percentile: number;
  size?: number;
}

export default function PercentileRing({ percentile, size = 180 }: PercentileRingProps) {
  const circleRef = useRef<SVGCircleElement>(null);
  const radius = size / 2 - 16;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    if (!circleRef.current) return;
    const offset = circumference - (percentile / 100) * circumference;
    circleRef.current.style.transition = 'stroke-dashoffset 1.5s ease-out';
    circleRef.current.style.strokeDashoffset = `${offset}`;
  }, [percentile, circumference]);

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={12}
        />
        {/* Animated progress */}
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E8442A"
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-bold text-brand-dark">{Math.round(percentile)}th</p>
        <p className="text-xs text-gray-500">Percentile</p>
      </div>
    </div>
  );
}
