import { create } from 'zustand';

interface DeviceInfo {
  id: string;
  model: string;
  battery: number;
  androidVersion: string;
  storage: string;
}

interface DeviceStore {
  connected: boolean;
  device: DeviceInfo | null;
  connecting: boolean;
  error: string | null;
  setConnected: (val: boolean) => void;
  setDevice: (device: DeviceInfo | null) => void;
  setConnecting: (val: boolean) => void;
  setError: (err: string | null) => void;
}

export const useDeviceStore = create<DeviceStore>((set) => ({
  connected: false,
  device: null,
  connecting: false,
  error: null,
  setConnected: (val) => set({ connected: val }),
  setDevice: (device) => set({ device }),
  setConnecting: (val) => set({ connecting: val }),
  setError: (err) => set({ error: err }),
}));
