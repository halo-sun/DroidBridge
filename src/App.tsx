import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Monitor, Bell, Phone, FolderOpen, Settings, Maximize2, Minimize2, X, Sun, Moon } from 'lucide-react';
import { Toaster } from 'sonner';
import MirrorPanel from './components/panels/MirrorPanel';
import NotificationsPanel from './components/panels/NotificationsPanel';
import SettingsPanel from './components/panels/SettingsPanel';
import CallsPanel from './components/panels/CallsPanel';
import FilesPanel from './components/panels/FilesPanel';
import { useDeviceStore } from './store/deviceStore';
import { cn } from './lib/cn';

type Panel = 'mirror' | 'notifications' | 'calls' | 'files' | 'settings';

const navItems: { id: Panel; icon: typeof Monitor; label: string; badge?: boolean }[] = [
  { id: 'mirror', icon: Monitor, label: 'Screen Mirror' },
  { id: 'notifications', icon: Bell, label: 'Notifications', badge: true },
  { id: 'calls', icon: Phone, label: 'Calls' },
  { id: 'files', icon: FolderOpen, label: 'Files' },
  { id: 'settings', icon: Settings, label: 'Settings' },
];

const panelVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

export default function App() {
  const [activePanel, setActivePanel] = useState<Panel>('mirror');
  const [isDark, setIsDark] = useState(true);
  const { connected, device } = useDeviceStore();
  const [notificationCount, setNotificationCount] = useState(0);

  React.useEffect(() => {
    (async () => {
      try {
        const s = await (window as any).electron?.getSettings();
        if (s?.theme) setIsDark(s.theme === 'dark');
      } catch (e) { /* ignore */ }
    })();

    (window as any).electron?.onSettingsUpdated((settings: any) => {
      if (settings?.theme) setIsDark(settings.theme === 'dark');
    });
  }, []);

  const fetchNotificationCount = useCallback(async () => {
    if (!connected || !device?.id) {
      setNotificationCount(0);
      return;
    }
    try {
      const result = await (window as any).electron?.getNotifications(device.id);
      if (result?.success) {
        setNotificationCount(result.notifications?.length ?? 0);
      }
    } catch (e) { /* ignore */ }
  }, [connected, device?.id]);

  useEffect(() => {
    if (!connected || !device?.id) {
      setNotificationCount(0);
      return;
    }
    fetchNotificationCount();
    const interval = setInterval(fetchNotificationCount, 5000);
    return () => clearInterval(interval);
  }, [connected, device?.id, fetchNotificationCount]);

  const renderPanel = () => {
    switch (activePanel) {
      case 'mirror': return <MirrorPanel isDark={isDark} />;
      case 'notifications': return <NotificationsPanel isDark={isDark} />;
      case 'calls': return <CallsPanel isDark={isDark} />;
      case 'files': return <FilesPanel isDark={isDark} />;
      case 'settings': return <SettingsPanel isDark={isDark} />;
      default: return (
        <div className="h-full flex items-center justify-center">
          <p className="text-muted text-sm">Unknown panel</p>
        </div>
      );
    }
  };

  return (
    <div className={cn(
      'flex flex-col h-screen w-screen overflow-hidden transition-theme',
      isDark ? 'bg-[#09090b] text-[#fafafa] dark' : 'bg-white text-[#09090b]'
    )}>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: isDark ? '#18181b' : '#ffffff',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
            color: isDark ? '#fafafa' : '#09090b',
            backdropFilter: 'blur(12px)',
          },
        }}
      />

      {/* Titlebar */}
      <div
        className={cn(
          'flex items-center justify-between px-4 h-12 border-b backdrop-blur-md transition-theme',
          isDark ? 'border-white/[0.08] bg-[#18181b]/60' : 'border-black/[0.08] bg-white/60'
        )}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-accent/20 flex items-center justify-center">
            <Monitor size={13} className="text-accent" />
          </div>
          <span className="font-semibold text-sm tracking-wide">DroidBridge</span>
        </div>

        <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <div className={cn(
                'w-2 h-2 rounded-full transition-colors',
                connected ? 'bg-success' : 'bg-muted'
              )} />
              {connected && (
                <div className="absolute inset-0 w-2 h-2 rounded-full bg-success animate-pulse-ring" />
              )}
            </div>
            <span className="text-xs text-muted font-mono">
              {connected ? device?.model : 'No device'}
            </span>
          </div>

          <button
            onClick={() => setIsDark(!isDark)}
            className={cn(
              'p-1.5 rounded-lg transition-all duration-200',
              isDark ? 'hover:bg-white/[0.06] text-[#a1a1aa]' : 'hover:bg-black/[0.06] text-gray-400'
            )}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <div className="w-px h-4 bg-white/[0.08]" />

          <div className="flex items-center gap-0.5">
            <button
              onClick={() => (window as any).electron?.minimizeWindow()}
              title="Minimize"
              className={cn(
                'p-1.5 rounded-lg transition-colors',
                isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.06]'
              )}
            >
              <Minimize2 size={13} />
            </button>
            <button
              onClick={() => (window as any).electron?.toggleMaximizeWindow()}
              title="Maximize"
              className={cn(
                'p-1.5 rounded-lg transition-colors',
                isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.06]'
              )}
            >
              <Maximize2 size={13} />
            </button>
            <button
              onClick={() => (window as any).electron?.closeWindow()}
              title="Close"
              className="p-1.5 rounded-lg hover:bg-error/20 text-error/80 hover:text-error transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={cn(
          'flex flex-col items-center py-3 gap-1.5 w-14 border-r transition-theme',
          isDark ? 'border-white/[0.08] bg-[#18181b]/40' : 'border-black/[0.08] bg-gray-50/80'
        )}>
          {navItems.map(({ id, icon: Icon, label, badge }) => (
            <div key={id} className="relative group">
              <button
                onClick={() => setActivePanel(id as Panel)}
                title={label}
                className={cn(
                  'sidebar-item',
                  activePanel === id ? 'sidebar-item-active' : 'sidebar-item-inactive'
                )}
              >
                <Icon size={18} />
                {activePanel === id && <div className="sidebar-indicator" />}
                {badge && notificationCount > 0 && (
                  <span className="notification-badge">{notificationCount > 99 ? '99+' : notificationCount}</span>
                )}
              </button>

              {/* Tooltip */}
              <div className={cn(
                'absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap',
                'opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150',
                'z-50',
                isDark ? 'bg-[#27272a] text-[#fafafa] border border-white/[0.08]' : 'bg-gray-800 text-white'
              )} style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Panel content with transitions */}
        <div className="flex-1 overflow-hidden p-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePanel}
              variants={panelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="h-full"
            >
              {renderPanel()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
