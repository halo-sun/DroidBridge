import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
  connectDevice: () => ipcRenderer.invoke('connect-device'),
  startMirror: (deviceId: string) => ipcRenderer.invoke('start-mirror', deviceId),
  stopMirror: () => ipcRenderer.invoke('stop-mirror'),
  onMirrorStatus: (cb: (status: string) => void) =>
    ipcRenderer.on('mirror-status', (_e, status) => cb(status)),
  getNotifications: (deviceId: string) => ipcRenderer.invoke('get-notifications', deviceId),
  dismissAllNotifications: (deviceId: string) => ipcRenderer.invoke('dismiss-all-notifications', deviceId),
  makeCall: (deviceId: string, number: string) => ipcRenderer.invoke('make-call', deviceId, number),
  acceptCall: (deviceId: string) => ipcRenderer.invoke('accept-call', deviceId),
  declineCall: (deviceId: string) => ipcRenderer.invoke('decline-call', deviceId),
  setSpeakerphone: (deviceId: string) => ipcRenderer.invoke('set-speakerphone', deviceId),
  toggleCallRecording: (deviceId: string) => ipcRenderer.invoke('toggle-call-recording', deviceId),
  getCallLog: (deviceId: string) => ipcRenderer.invoke('get-call-log', deviceId),
  getContacts: (deviceId: string) => ipcRenderer.invoke('get-contacts', deviceId),
  getStorageRoots: (deviceId: string) => ipcRenderer.invoke('get-storage-roots', deviceId),
  listFiles: (deviceId: string, path: string) => ipcRenderer.invoke('list-files', deviceId, path),
  pullFile: (deviceId: string, remotePath: string, localPath: string) => ipcRenderer.invoke('pull-file', deviceId, remotePath, localPath),
  pushFile: (deviceId: string, localPath: string, remotePath: string) => ipcRenderer.invoke('push-file', deviceId, localPath, remotePath),
  deleteFile: (deviceId: string, remotePath: string) => ipcRenderer.invoke('delete-file', deviceId, remotePath),
  onTransferProgress: (cb: (progress: number) => void) =>
    ipcRenderer.on('transfer-progress', (_e, progress) => cb(progress)),
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (settings: any) => ipcRenderer.invoke('set-settings', settings),
  restartAdb: () => ipcRenderer.invoke('restart-adb'),
  // Launch app (kept for future use)
  launchApp: (deviceId: string, packageName: string) => ipcRenderer.invoke('launch-app', deviceId, packageName),
  // Settings updates listener
  onSettingsUpdated: (cb: (settings: any) => void) => ipcRenderer.on('settings-updated', (_e, settings) => cb(settings)),
  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window-toggle-maximize'),
  closeWindow: () => ipcRenderer.invoke('window-close'),
  // Folder picker
  selectFolder: () => ipcRenderer.invoke('select-folder'),
});
