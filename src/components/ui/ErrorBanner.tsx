import React, { useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  rawSnippet?: string;
  isDark?: boolean;
}

export function ErrorBanner({ message, onRetry, rawSnippet, isDark = true }: ErrorBannerProps) {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className={cn(
      'rounded-xl border border-error/20 bg-error/5 p-4 animate-slide-in-up',
    )}>
      <div className="flex items-start gap-3">
        <AlertTriangle size={16} className="text-error flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm text-error">{message}</p>
          <div className="flex items-center gap-2 mt-2">
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-1.5 text-xs text-error/80 hover:text-error transition-colors"
              >
                <RefreshCw size={11} />
                Retry
              </button>
            )}
            {rawSnippet && (
              <button
                onClick={() => setShowRaw(s => !s)}
                className="text-xs text-error/60 hover:text-error underline transition-colors"
              >
                {showRaw ? 'Hide raw' : 'Show raw'}
              </button>
            )}
          </div>
          {showRaw && rawSnippet && (
            <pre className="mt-2 max-h-40 overflow-auto text-xs font-mono bg-black/20 p-2 rounded-lg whitespace-pre-wrap">
              {rawSnippet}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
