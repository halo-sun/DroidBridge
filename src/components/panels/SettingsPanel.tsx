import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, RotateCcw, Save, FolderOpen, Wifi, Monitor, Bell, Palette, Zap } from 'lucide-react';
import { useDeviceStore } from '../../store/deviceStore';
import { cn } from '../../lib/cn';
import { getThemeColors } from '../../lib/theme';
import { toast } from 'sonner';

export default function SettingsPanel({ isDark }: { isDark: boolean }) {
  const { connected } = useDeviceStore();
  const [saving, setSaving] = useState(false);
  const t = getThemeColors(isDark);

  const [adbPath, setAdbPath] = useState('');
  const [scrcpyPath, setScrcpyPath] = useState('');
  const [mirrorResolution, setMirrorResolution] = useState<'low'|'medium'|'high'>('medium');
  const [notificationIntervalSeconds, setNotificationIntervalSeconds] = useState<number>(5);
  const [defaultDownloadFolder, setDefaultDownloadFolder] = useState('');
  const [theme, setTheme] = useState<'dark'|'light'>('dark');
  const [wifiAdbIp, setWifiAdbIp] = useState('');
  const [wifiAdbPort, setWifiAdbPort] = useState<number>(5555);

  useEffect(() => {
    (async () => {
      try {
        const settings = await (window as any).electron?.getSettings();
        if (settings) {
          setAdbPath(settings.adbPath ?? '');
          setScrcpyPath(settings.scrcpyPath ?? '');
          setMirrorResolution(settings.mirrorResolution ?? 'medium');
          setNotificationIntervalSeconds(settings.notificationIntervalSeconds ?? 5);
          setDefaultDownloadFolder(settings.defaultDownloadFolder ?? '');
          setTheme(settings.theme ?? 'dark');
          setWifiAdbIp(settings.wifiAdbIp ?? '');
          setWifiAdbPort(settings.wifiAdbPort ?? 5555);
        }
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const settings = {
      adbPath, scrcpyPath, mirrorResolution, notificationIntervalSeconds,
      defaultDownloadFolder, theme, wifiAdbIp, wifiAdbPort,
    };
    try {
      const res = await (window as any).electron?.setSettings(settings);
      if (res?.success) {
        toast.success('Settings saved');
      } else {
        toast.error('Failed to save: ' + (res?.error ?? 'unknown'));
      }
    } catch (e: any) {
      toast.error('Failed to save: ' + (e?.message ?? String(e)));
    } finally {
      setSaving(false);
    }
  };

  const handleRestartAdb = async () => {
    toast.loading('Restarting ADB...');
    const res = await (window as any).electron?.restartAdb();
    toast.dismiss();
    if (res?.success) toast.success('ADB restarted');
    else toast.error('Restart failed: ' + (res?.error ?? 'unknown'));
  };

  const handleChooseFolder = async () => {
    try {
      const res = await (window as any).electron?.selectFolder();
      if (res && res.filePaths && res.filePaths[0]) {
        setDefaultDownloadFolder(res.filePaths[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetDefaults = async () => {
    setAdbPath(''); setScrcpyPath(''); setMirrorResolution('medium');
    setNotificationIntervalSeconds(5); setDefaultDownloadFolder('');
    setTheme('dark'); setWifiAdbIp(''); setWifiAdbPort(5555);
    toast.info('Reset to defaults');
  };

  const sections = [
    {
      title: 'Connection',
      description: 'Device connection & ADB options',
      icon: Wifi,
      content: (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1.5">ADB path override</label>
            <input value={adbPath} onChange={e => setAdbPath(e.target.value)} className="input-field" placeholder="e.g., C:\adb\platform-tools\adb.exe" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">scrcpy path override</label>
            <input value={scrcpyPath} onChange={e => setScrcpyPath(e.target.value)} className="input-field" placeholder="Optional: full path to scrcpy" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">WiFi ADB (IP)</label>
            <input value={wifiAdbIp} onChange={e => setWifiAdbIp(e.target.value)} className="input-field" placeholder="192.168.1.100" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">WiFi ADB Port</label>
            <input type="number" value={wifiAdbPort} onChange={e => setWifiAdbPort(parseInt(e.target.value || '5555'))} className="input-field" />
          </div>
        </div>
      ),
    },
    {
      title: 'Defaults',
      description: 'UI & transfer defaults for a smoother experience',
      icon: Monitor,
      content: (
        <div className="grid grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-xs font-medium block mb-1.5">Mirror resolution</label>
            <select value={mirrorResolution} onChange={e => setMirrorResolution(e.target.value as any)} className="input-field">
              <option value="low">Low (faster)</option>
              <option value="medium">Medium (balanced)</option>
              <option value="high">High (best quality)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Notification refresh (s)</label>
            <input type="number" value={notificationIntervalSeconds} onChange={e => setNotificationIntervalSeconds(parseInt(e.target.value || '5'))} className="input-field" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Default download folder</label>
            <div className="flex gap-2">
              <input value={defaultDownloadFolder} onChange={e => setDefaultDownloadFolder(e.target.value)} className="input-field flex-1" />
              <button onClick={handleChooseFolder} className={cn('px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors', t.border, t.hover)}>
                <FolderOpen size={14} />
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Theme</label>
            <select value={theme} onChange={e => setTheme(e.target.value as any)} className="input-field">
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </div>
        </div>
      ),
    },
    {
      title: 'Advanced',
      description: 'Advanced controls for power users',
      icon: Zap,
      content: (
        <div className="flex items-center gap-3">
          <button onClick={handleRestartAdb} className="btn-danger text-xs">
            <RotateCcw size={12} />
            Restart ADB
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Settings</h2>
          <p className={cn('text-sm', t.muted)}>Configure connection, defaults, and advanced options</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleResetDefaults} className={cn('btn-ghost text-xs', t.muted)}>
            <RotateCcw size={12} />
            Reset
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            disabled={saving}
            className="btn-primary text-xs"
          >
            {saving ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={12} />
            )}
            Save
          </motion.button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {sections.map((section, i) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                <section.icon size={16} className="text-accent" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{section.title}</h3>
                <p className={cn('text-xs', t.muted)}>{section.description}</p>
              </div>
            </div>
            {section.content}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
