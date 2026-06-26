import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  isDark?: boolean;
}

export function EmptyState({ icon: Icon, title, description, action, isDark = true }: EmptyStateProps) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 animate-fade-in">
      <div className={cn(
        'w-16 h-16 rounded-2xl flex items-center justify-center',
        isDark ? 'bg-white/[0.04]' : 'bg-gray-100'
      )}>
        <Icon size={28} className="text-muted" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium">{title}</p>
        {description && (
          <p className={cn('text-xs mt-1 max-w-[240px]', isDark ? 'text-[#a1a1aa]' : 'text-gray-500')}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
