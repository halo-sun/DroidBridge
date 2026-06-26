import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import { BrowserWindow } from 'electron';
import { getSettings } from './settings';
import { getScrcpyPathAsync, getPlatformToolsDirAsync } from './bundled-paths';

let scrcpyProcess: ChildProcess | null = null;

export async function startScrcpy(deviceId: string, win: BrowserWindow) {
  if (scrcpyProcess) {
    stopScrcpy();
  }

  const scrcpyBin = await getScrcpyPathAsync();
  const platformToolsDir = await getPlatformToolsDirAsync();

  const args: string[] = [
    '-s', deviceId,
    '--window-title', 'DroidBridge Mirror',
    '--window-width', '400',
    '--window-height', '800',
    '--always-on-top',
    '--no-audio',
  ];

  // Map mirror resolution to max size
  const settings = await getSettings();
  if (settings.mirrorResolution === 'low') args.push('--max-size', '800');
  else if (settings.mirrorResolution === 'medium') args.push('--max-size', '1280');
  else if (settings.mirrorResolution === 'high') args.push('--max-size', '1920');

  // Inject platform-tools into PATH so scrcpy finds ADB
  const env = {
    ...process.env,
    PATH: `${platformToolsDir}${path.delimiter}${process.env.PATH}`,
  };

  scrcpyProcess = spawn(scrcpyBin, args, { env });

  scrcpyProcess.stdout?.on('data', (data) => {
    console.log('scrcpy:', data.toString());
    win.webContents.send('mirror-status', 'running');
  });

  scrcpyProcess.stderr?.on('data', (data) => {
    const msg = data.toString();
    console.log('scrcpy stderr:', msg);
    if (msg.includes('Connected to')) {
      win.webContents.send('mirror-status', 'running');
    }
  });

  scrcpyProcess.on('close', (code) => {
    console.log('scrcpy closed with code', code);
    win.webContents.send('mirror-status', 'stopped');
    scrcpyProcess = null;
  });

  scrcpyProcess.on('error', (err) => {
    console.error('scrcpy error:', err);
    win.webContents.send('mirror-status', 'error');
    scrcpyProcess = null;
  });
}

export function stopScrcpy() {
  if (scrcpyProcess) {
    scrcpyProcess.kill();
    scrcpyProcess = null;
  }
}

export function isScrcpyRunning() {
  return scrcpyProcess !== null;
}
