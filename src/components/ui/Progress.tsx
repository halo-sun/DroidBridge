import React from 'react';
import { cn } from '../../lib/cn';

interface ProgressProps {
  value: number;
  max?: number;
  className?: string;
  showLabel?: boolean;
  isDark?: boolean;
}

export function Progress({ value, max = 100, className, showLabel = false, isDark = true }: ProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={cn('w-full', className)}>
      <div className={cn(
        'h-1.5 rounded-full overflow-hidden',
        isDark ? 'bg-white/[0.06]' : 'bg-gray-200'
      )}>
        <div
          className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <p className={cn('text-xs mt-1', isDark ? 'text-[#a1a1aa]' : 'text-gray-500')}>
          {Math.round(percentage)}%
        </p>
      )}
    </div>
  );
}
