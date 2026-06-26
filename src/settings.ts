import { app } from 'electron';
import fs from 'fs';
import path from 'path';

export interface Settings {
  adbPath?: string;
  scrcpyPath?: string;
  mirrorResolution?: 'low' | 'medium' | 'high';
  notificationIntervalSeconds?: number;
  defaultDownloadFolder?: string;
  theme?: 'dark' | 'light';
  wifiAdbIp?: string;
  wifiAdbPort?: number;
}

const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');

const DEFAULTS: Settings = {
  adbPath: '',
  scrcpyPath: '',
  mirrorResolution: 'medium',
  notificationIntervalSeconds: 5,
  defaultDownloadFolder: app.getPath('downloads'),
  theme: 'dark',
  wifiAdbIp: '',
  wifiAdbPort: 5555,
};

export async function getSettings(): Promise<Settings> {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) {
      await saveSettings(DEFAULTS);
      return DEFAULTS;
    }
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Settings;
    return Object.assign({}, DEFAULTS, parsed);
  } catch (e: any) {
    console.error('getSettings error', e?.message ?? e);
    return DEFAULTS;
  }
}

export async function saveSettings(settings: Settings): Promise<{ success: boolean; error?: string }> {
  try {
    const toWrite = Object.assign({}, DEFAULTS, settings);
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(toWrite, null, 2), 'utf-8');
    return { success: true };
  } catch (e: any) {
    console.error('saveSettings error', e?.message ?? e);
    return { success: false, error: e?.message ?? String(e) };
  }
}
