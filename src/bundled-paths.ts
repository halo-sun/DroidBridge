import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import { app } from 'electron';

function getResourcesPath(): string {
  if (app.isPackaged) {
    return process.resourcesPath;
  }
  return path.join(__dirname, '..');
}

function findInPath(binary: string): string | null {
  try {
    const cmd = process.platform === 'win32'
      ? `where ${binary}`
      : `which ${binary}`;
    const result = execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
    // 'where' returns all matches on separate lines — take the first
    const firstLine = result.split('\n')[0]?.trim();
    if (firstLine && fs.existsSync(firstLine)) return firstLine;
  } catch {
    // not found in PATH
  }
  return null;
}

export function getAdbPath(): string {
  // 1. Check user setting first
  try {
    const { getSettings } = require('./settings');
    const s = getSettings();
    if (s.adbPath && s.adbPath.trim() && fs.existsSync(s.adbPath.trim())) {
      return s.adbPath.trim();
    }
  } catch { /* ignore */ }

  // 2. Check if adb is already installed system-wide
  const systemAdb = findInPath('adb');
  if (systemAdb) return systemAdb;

  // 3. Fall back to bundled version
  const resourcesPath = getResourcesPath();
  const bundledAdb = path.join(resourcesPath, 'platform-tools', 'adb.exe');
  if (fs.existsSync(bundledAdb)) return bundledAdb;

  // 4. Last resort — hope it's in PATH somehow
  return 'adb';
}

export function getScrcpyPath(): string {
  // 1. Check user setting first
  try {
    const { getSettings } = require('./settings');
    const s = getSettings();
    if (s.scrcpyPath && s.scrcpyPath.trim() && fs.existsSync(s.scrcpyPath.trim())) {
      return s.scrcpyPath.trim();
    }
  } catch { /* ignore */ }

  // 2. Check if scrcpy is already installed system-wide
  const systemScrcpy = findInPath('scrcpy');
  if (systemScrcpy) return systemScrcpy;

  // 3. Fall back to bundled version
  const resourcesPath = getResourcesPath();
  const bundledScrcpy = path.join(resourcesPath, 'scrcpy', 'scrcpy.exe');
  if (fs.existsSync(bundledScrcpy)) return bundledScrcpy;

  // 4. Last resort
  return 'scrcpy';
}

export function getPlatformToolsDir(): string {
  // If system adb exists, its directory contains platform-tools
  const systemAdb = findInPath('adb');
  if (systemAdb) {
    return path.dirname(systemAdb);
  }

  // Fall back to bundled
  const resourcesPath = getResourcesPath();
  return path.join(resourcesPath, 'platform-tools');
}

// Async versions for use in async contexts (settings requires async)
export async function getAdbPathAsync(): Promise<string> {
  try {
    const { getSettings } = require('./settings');
    const s = await getSettings();
    if (s.adbPath && s.adbPath.trim() && fs.existsSync(s.adbPath.trim())) {
      return s.adbPath.trim();
    }
  } catch { /* ignore */ }

  const systemAdb = findInPath('adb');
  if (systemAdb) return systemAdb;

  const resourcesPath = getResourcesPath();
  const bundledAdb = path.join(resourcesPath, 'platform-tools', 'adb.exe');
  if (fs.existsSync(bundledAdb)) return bundledAdb;

  return 'adb';
}

export async function getScrcpyPathAsync(): Promise<string> {
  try {
    const { getSettings } = require('./settings');
    const s = await getSettings();
    if (s.scrcpyPath && s.scrcpyPath.trim() && fs.existsSync(s.scrcpyPath.trim())) {
      return s.scrcpyPath.trim();
    }
  } catch { /* ignore */ }

  const systemScrcpy = findInPath('scrcpy');
  if (systemScrcpy) return systemScrcpy;

  const resourcesPath = getResourcesPath();
  const bundledScrcpy = path.join(resourcesPath, 'scrcpy', 'scrcpy.exe');
  if (fs.existsSync(bundledScrcpy)) return bundledScrcpy;

  return 'scrcpy';
}

export async function getPlatformToolsDirAsync(): Promise<string> {
  const systemAdb = findInPath('adb');
  if (systemAdb) {
    return path.dirname(systemAdb);
  }

  const resourcesPath = getResourcesPath();
  return path.join(resourcesPath, 'platform-tools');
}

// Status info for the UI
export function getDependencyStatus(): { adb: string; scrcpy: string } {
  const adbPath = getAdbPath();
  const scrcpyPath = getScrcpyPath();

  const adbSource = adbPath.includes('platform-tools') && adbPath.includes('resources')
    ? 'bundled'
    : findInPath('adb') ? 'system' : 'custom';

  const scrcpySource = scrcpyPath.includes('resources') && scrcpyPath.includes('scrcpy')
    ? 'bundled'
    : findInPath('scrcpy') ? 'system' : 'custom';

  return { adb: adbSource, scrcpy: scrcpySource };
}
