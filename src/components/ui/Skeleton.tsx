import React from 'react';
import { cn } from '../../lib/cn';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={cn('skeleton', className)} />
  );
}

export function NotificationSkeleton({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 animate-fade-in">
      <Skeleton className="w-8 h-8 rounded-lg flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-10" />
        </div>
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function FileSkeleton({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5 animate-fade-in">
      <Skeleton className="w-4 h-4 flex-shrink-0" />
      <Skeleton className="h-3.5 flex-1 max-w-[200px]" />
      <Skeleton className="h-3 w-12 flex-shrink-0" />
    </div>
  );
}

export function CallSkeleton({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 animate-fade-in">
      <Skeleton className="w-4 h-4 flex-shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-3 w-8 flex-shrink-0" />
    </div>
  );
}
