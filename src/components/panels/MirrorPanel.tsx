import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Usb, Zap, Battery, HardDrive, Wifi } from 'lucide-react';
import { useDeviceStore } from '../../store/deviceStore';
import { cn } from '../../lib/cn';
import { getThemeColors } from '../../lib/theme';
import { Skeleton } from '../ui/Skeleton';

export default function MirrorPanel({ isDark }: { isDark: boolean }) {
  const { connected, device, connecting, error, setConnecting, setConnected, setDevice, setError } = useDeviceStore();
  const [mirrorStatus, setMirrorStatus] = useState<'idle' | 'running' | 'error'>('idle');
  const t = getThemeColors(isDark);

  useEffect(() => {
    (window as any).electron?.onMirrorStatus((status: string) => {
      if (status === 'running') setMirrorStatus('running');
      if (status === 'stopped' || status === 'error') setMirrorStatus('idle');
    });
  }, []);

  const handleConnect = async () => {
    setConnecting(true);
    setError(null);
    try {
      const result = await (window as any).electron?.connectDevice();
      if (result?.success) {
        setDevice(result.device);
        setConnected(true);
      } else {
        setError(result?.error || 'Could not connect. Check USB and try again.');
      }
    } catch (e) {
      setError('ADB not found. Install Android Platform Tools and add to PATH.');
    } finally {
      setConnecting(false);
    }
  };

  const handleStartMirror = async () => {
    if (!device) return;
    await (window as any).electron?.startMirror(device.id);
    setMirrorStatus('running');
  };

  const handleStopMirror = async () => {
    await (window as any).electron?.stopMirror();
    setMirrorStatus('idle');
  };

  const stopMirrorIfRunning = async () => {
    if (mirrorStatus === 'running') {
      await (window as any).electron?.stopMirror();
      setMirrorStatus('idle');
    }
  };

  if (!connected) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="w-20 h-20 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center"
        >
          <Monitor size={36} className="text-accent" />
        </motion.div>

        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.3 }}
          className="text-center"
        >
          <h2 className="text-lg font-semibold mb-1.5">Connect your phone</h2>
          <p className={cn('text-sm max-w-xs text-balance', t.muted)}>
            Connect your Android phone via USB and enable USB Debugging in Developer Options.
          </p>
        </motion.div>

        {error && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="px-4 py-3 rounded-xl bg-error/5 border border-error/20 text-error text-sm max-w-sm text-center"
          >
            {error}
          </motion.div>
        )}

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleConnect}
          disabled={connecting}
          className="btn-primary"
        >
          {connecting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <Usb size={16} />
              Connect via USB
            </>
          )}
        </motion.button>

        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className={cn('glass-card p-4 max-w-sm w-full')}
        >
          <p className={cn('text-xs font-medium mb-3 uppercase tracking-wider', t.muted)}>Setup Steps</p>
          {[
            'Go to Settings → About Phone',
            'Tap Build Number 7 times',
            'Enable USB Debugging in Developer Options',
            'Connect phone via USB → tap Allow on phone',
          ].map((step, i) => (
            <motion.div
              key={i}
              initial={{ x: -10, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 + i * 0.05 }}
              className="flex items-start gap-3 mb-2.5 last:mb-0"
            >
              <span className="text-xs text-accent font-mono font-semibold mt-0.5 w-4">{i + 1}</span>
              <span className={cn('text-xs', t.muted)}>{step}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Device info bar */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-card p-4 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-2.5 h-2.5 rounded-full bg-success" />
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-success animate-pulse-ring" />
          </div>
          <div>
            <p className="text-sm font-semibold">{device?.model}</p>
            <div className="flex items-center gap-3 mt-0.5">
              <span className={cn('text-xs flex items-center gap-1', t.muted)}>
                <Zap size={10} className="text-success" />
                Android {device?.androidVersion}
              </span>
              <span className={cn('text-xs flex items-center gap-1', t.muted)}>
                <Battery size={10} className={device?.battery && device.battery < 20 ? 'text-warning' : 'text-success'} />
                {device?.battery}%
              </span>
              <span className={cn('text-xs flex items-center gap-1', t.muted)}>
                <HardDrive size={10} />
                {device?.storage}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={async () => { await stopMirrorIfRunning(); setConnected(false); setDevice(null); }}
          className="btn-danger text-xs"
        >
          Disconnect
        </button>
      </motion.div>

      {/* Mirror area */}
      <motion.div
        initial={{ scale: 0.98, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex-1 glass-card flex flex-col items-center justify-center gap-4"
      >
        {mirrorStatus === 'idle' ? (
          <>
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center"
            >
              <Monitor size={28} className="text-accent" />
            </motion.div>
            <div className="text-center">
              <p className="text-sm font-medium mb-1">Screen Mirror</p>
              <p className={cn('text-xs max-w-xs', t.muted)}>
                Mirror opens in a separate window. Keep it side by side with DroidBridge.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStartMirror}
              className="btn-primary"
            >
              <Monitor size={15} />
              Start Mirroring
            </motion.button>
          </>
        ) : (
          <>
            <div className="relative">
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 rounded-2xl bg-success/10 border border-success/20 flex items-center justify-center"
              >
                <Monitor size={28} className="text-success" />
              </motion.div>
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-success animate-pulse" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium mb-1">Mirroring Active</p>
              <p className={cn('text-xs', t.muted)}>Your phone screen is showing in the mirror window.</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStopMirror}
              className="btn-danger"
            >
              Stop Mirroring
            </motion.button>
          </>
        )}
      </motion.div>
    </div>
  );
}
