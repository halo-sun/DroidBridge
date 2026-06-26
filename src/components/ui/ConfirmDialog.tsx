import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '../../lib/cn';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isDark?: boolean;
}

export function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  danger = false, onConfirm, onCancel, isDark = true,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-fade-in">
      <div
        className={cn(
          'w-11/12 max-w-md rounded-2xl p-6 animate-scale-in',
          isDark ? 'bg-[#18181b]/95 border border-white/[0.08]' : 'bg-white border border-black/[0.08]'
        )}
        style={{ boxShadow: '0 8px 48px rgba(0,0,0,0.6)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {danger && (
              <div className="w-8 h-8 rounded-lg bg-error/10 flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={16} className="text-error" />
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className={cn('text-xs mt-1', isDark ? 'text-[#a1a1aa]' : 'text-gray-500')}>
                {message}
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className={cn(
              'p-1 rounded-lg transition-colors',
              isDark ? 'hover:bg-white/[0.06] text-[#a1a1aa]' : 'hover:bg-black/[0.06] text-gray-400'
            )}
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onCancel}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
              isDark ? 'hover:bg-white/[0.06] text-[#a1a1aa]' : 'hover:bg-black/[0.04] text-gray-500'
            )}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
              danger
                ? 'bg-error/10 border border-error/20 text-error hover:bg-error/20'
                : 'bg-accent hover:bg-accent-hover text-white'
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
