import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, RefreshCw, Trash2, X } from 'lucide-react';
import { useDeviceStore } from '../../store/deviceStore';
import { cn } from '../../lib/cn';
import { getThemeColors } from '../../lib/theme';
import { NotificationSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { ErrorBanner } from '../ui/ErrorBanner';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { toast } from 'sonner';

interface Notification {
  id: string;
  pkg?: string;
  app: string;
  title: string;
  body: string;
  time: string;
}

export default function NotificationsPanel({ isDark }: { isDark: boolean }) {
  const { connected, device } = useDeviceStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [rawSnippet, setRawSnippet] = useState<string>('');
  const [selected, setSelected] = useState<Notification | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const t = getThemeColors(isDark);

  const fetchNotifications = useCallback(async () => {
    if (!device?.id) return;
    setLoading(true);
    try {
      const result = await (window as any).electron?.getNotifications(device.id);
      if (result?.success) {
        setNotifications(result.notifications);
        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        setError('');
        setRawSnippet(result.rawSnippet ?? '');
      } else {
        setNotifications([]);
        setError(result?.error ?? 'Failed to fetch notifications');
        setRawSnippet(result?.rawSnippet ?? '');
      }
    } finally {
      setLoading(false);
    }
  }, [device?.id]);

  useEffect(() => {
    if (!connected || !device?.id) return;
    let intervalId: NodeJS.Timeout | null = null;
    (async () => {
      try {
        const s = await (window as any).electron?.getSettings();
        const intervalMs = (s?.notificationIntervalSeconds ?? 5) * 1000;
        fetchNotifications();
        intervalId = setInterval(fetchNotifications, intervalMs);
      } catch (e) {
        fetchNotifications();
        intervalId = setInterval(fetchNotifications, 5000);
      }
    })();
    return () => { if (intervalId) clearInterval(intervalId); };
  }, [connected, device?.id, fetchNotifications]);

  const handleClearAll = async () => {
    if (!device?.id) return;
    await (window as any).electron?.dismissAllNotifications(device.id);
    setNotifications([]);
    setShowClearConfirm(false);
    toast.success('All notifications cleared');
  };

  const handleDismiss = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  if (!connected) {
    return (
      <EmptyState
        icon={Bell}
        title="Connect your phone"
        description="Connect your phone to see notifications"
        isDark={isDark}
      />
    );
  }

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Notifications</h2>
          {lastUpdated && (
            <p className={cn('text-xs', t.muted)}>Updated {lastUpdated}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className={cn('btn-ghost', t.border, 'border', isDark ? '' : 'hover:bg-black/[0.04]')}
          >
            <RefreshCw size={12} className={cn(loading && 'animate-spin')} />
            Refresh
          </button>
          {notifications.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="btn-danger text-xs"
            >
              <Trash2 size={12} />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Notification list */}
      <div className="flex-1 glass-card overflow-hidden">
        {error ? (
          <div className="p-4">
            <ErrorBanner
              message={error}
              onRetry={fetchNotifications}
              rawSnippet={rawSnippet}
              isDark={isDark}
            />
          </div>
        ) : loading && notifications.length === 0 ? (
          <div className="overflow-y-auto h-full">
            {Array.from({ length: 5 }).map((_, i) => (
              <NotificationSkeleton key={i} isDark={isDark} />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications right now"
            description="New notifications will appear here automatically"
            isDark={isDark}
          />
        ) : (
          <div className="overflow-y-auto h-full">
            <AnimatePresence>
              {notifications.map((notif, i) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12, height: 0 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => setSelected(notif)}
                  className={cn(
                    'cursor-pointer flex items-start gap-3 px-4 py-3 transition-all duration-150',
                    t.cardHover,
                    i !== notifications.length - 1 && cn('border-b', t.divider)
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs text-accent font-semibold">
                      {notif.app.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-medium text-accent truncate">{notif.app}</span>
                      <span className={cn('text-xs flex-shrink-0', t.muted)}>{notif.time}</span>
                    </div>
                    {notif.title && (
                      <p className="text-sm font-medium truncate">{notif.title}</p>
                    )}
                    {notif.body && (
                      <p className={cn('text-xs line-clamp-2', t.muted)}>{notif.body}</p>
                    )}
                  </div>

                  <button
                    onClick={(e) => { e.stopPropagation(); handleDismiss(notif.id); }}
                    className={cn(
                      'p-1 rounded-lg transition-colors flex-shrink-0 mt-0.5',
                      t.muted, 'hover:text-error hover:bg-error/10'
                    )}
                  >
                    <X size={12} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'w-11/12 max-w-2xl rounded-2xl p-6',
                isDark ? 'bg-[#18181b]/95 border border-white/[0.08]' : 'bg-white border border-black/[0.08]'
              )}
              style={{ boxShadow: '0 8px 48px rgba(0,0,0,0.6)' }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{selected.app}</h3>
                    <span className={cn('text-xs', t.muted)}>{selected.time}</span>
                  </div>
                  {selected.title && <p className="mt-2 text-sm font-medium">{selected.title}</p>}
                  {selected.body && (
                    <pre className="mt-3 p-3 bg-black/20 rounded-xl text-xs font-mono whitespace-pre-wrap max-h-60 overflow-auto">
                      {selected.body}
                    </pre>
                  )}
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button onClick={() => setSelected(null)} className="btn-ghost">
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear all confirm dialog */}
      <ConfirmDialog
        open={showClearConfirm}
        title="Clear all notifications"
        message="This will dismiss all notifications from your device. This action cannot be undone."
        confirmLabel="Clear All"
        danger
        onConfirm={handleClearAll}
        onCancel={() => setShowClearConfirm(false)}
        isDark={isDark}
      />
    </div>
  );
}
