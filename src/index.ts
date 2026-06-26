import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import {
  getConnectedDevice,
  getNotifications,
  dismissNotification,
  makeCall,
  acceptCall,
  declineCall,
  setSpeakerphone,
  toggleCallRecording,
  getCallLog,
  getContacts,
  getStorageRoots,
  listFiles,
  pullFile,
  pushFile,
  deleteFile,
  restartAdb,
  launchApp,
} from './adb';
import { getSettings, saveSettings } from './settings';
import { startScrcpy, stopScrcpy } from './scrcpy';

declare const MAIN_WINDOW_WEBPACK_ENTRY: string;
declare const MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string;

if (require('electron-squirrel-startup')) app.quit();

let mainWindow: BrowserWindow | null = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 700,
    minWidth: 800,
    minHeight: 500,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#09090b',
    webPreferences: {
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
      nodeIntegration: false,
      contextIsolation: true,
    },
  });
  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);
};

ipcMain.handle('connect-device', async () => await getConnectedDevice());
ipcMain.handle('start-mirror', async (_e, deviceId) => {
  if (!mainWindow) return { success: false };
  await startScrcpy(deviceId, mainWindow);
  return { success: true };
});
ipcMain.handle('stop-mirror', async () => { stopScrcpy(); return { success: true }; });
ipcMain.handle('get-notifications', async (_e, deviceId) => await getNotifications(deviceId));
ipcMain.handle('dismiss-all-notifications', async (_e, deviceId) => await dismissNotification(deviceId));
ipcMain.handle('make-call', async (_e, deviceId, number) => await makeCall(deviceId, number));
ipcMain.handle('accept-call', async (_e, deviceId) => await acceptCall(deviceId));
ipcMain.handle('decline-call', async (_e, deviceId) => await declineCall(deviceId));
ipcMain.handle('set-speakerphone', async (_e, deviceId) => await setSpeakerphone(deviceId));
ipcMain.handle('toggle-call-recording', async (_e, deviceId) => await toggleCallRecording(deviceId));
ipcMain.handle('get-call-log', async (_e, deviceId) => await getCallLog(deviceId));
ipcMain.handle('get-contacts', async (_e, deviceId) => await getContacts(deviceId));
ipcMain.handle('get-storage-roots', async (_e, deviceId) => await getStorageRoots(deviceId));
ipcMain.handle('list-files', async (_e, deviceId, path) => await listFiles(deviceId, path));
ipcMain.handle('pull-file', async (_e, deviceId, remotePath, localPath) => await pullFile(deviceId, remotePath, localPath, mainWindow!));
ipcMain.handle('push-file', async (_e, deviceId, localPath, remotePath) => await pushFile(deviceId, localPath, remotePath, mainWindow!));
ipcMain.handle('delete-file', async (_e, deviceId, remotePath) => await deleteFile(deviceId, remotePath));

// Settings IPC
ipcMain.handle('get-settings', async () => await getSettings());
ipcMain.handle('set-settings', async (_e, newSettings) => {
  const res = await saveSettings(newSettings);
  // Notify renderer(s) about the change so UI can react (theme, intervals)
  try {
    if (mainWindow) mainWindow.webContents.send('settings-updated', newSettings);
  } catch (e) { console.error('failed to send settings-updated', e); }
  return res;
});

// Restart ADB
ipcMain.handle('restart-adb', async () => await restartAdb());

// Launch app on device
ipcMain.handle('launch-app', async (_e, deviceId, packageName) => await launchApp(deviceId, packageName));

// Window controls
ipcMain.handle('window-minimize', async () => { if (mainWindow) mainWindow.minimize(); return { success: true }; });
ipcMain.handle('window-toggle-maximize', async () => { if (mainWindow) { if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize(); } return { success: true }; });
ipcMain.handle('window-close', async () => { if (mainWindow) mainWindow.close(); return { success: true }; });

// Folder picker for settings
ipcMain.handle('select-folder', async () => {
  if (!mainWindow) return { canceled: true };
  const res = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'] });
  return res;
});

app.on('ready', createWindow);
app.on('window-all-closed', () => { stopScrcpy(); if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
