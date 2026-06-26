import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync, createWriteStream, unlinkSync, readdirSync, renameSync, statSync, rmSync } from 'fs';
import { join } from 'path';
import https from 'https';
import http from 'http';
import { pipeline } from 'stream/promises';

const ROOT = join(import.meta.dirname, '..');
const RESOURCES = join(ROOT, 'resources');

const ADB_URL = 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip';
const ADB_DIR = join(RESOURCES, 'platform-tools');
const ADB_EXE = join(ADB_DIR, 'adb.exe');

const SCRCPY_VERSION = '3.2';
const SCRCPY_URL = `https://github.com/Genymobile/scrcpy/releases/download/v${SCRCPY_VERSION}/scrcpy-win64-v${SCRCPY_VERSION}.zip`;
const SCRCPY_DIR = join(RESOURCES, 'scrcpy');
const SCRCPY_EXE = join(SCRCPY_DIR, 'scrcpy.exe');

function download(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, { headers: { 'User-Agent': 'DroidBridge-Installer' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return download(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      resolve(res);
    });
    req.on('error', reject);
  });
}

async function downloadFile(url, destPath) {
  console.log(`  Downloading ${url}`);
  const res = await download(url);
  const ws = createWriteStream(destPath);
  await pipeline(res, ws);
  console.log(`  Saved to ${destPath}`);
}

function extractZip(zipPath, destDir) {
  console.log(`  Extracting to ${destDir}...`);
  execSync(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${destDir}' -Force"`, { stdio: 'inherit' });
  console.log(`  Extracted.`);
}

async function downloadAdb() {
  if (existsSync(ADB_EXE)) {
    console.log('ADB already exists, skipping download.');
    return;
  }

  console.log('Downloading ADB (Android Platform Tools)...');
  mkdirSync(ADB_DIR, { recursive: true });
  const zipPath = join(RESOURCES, 'platform-tools.zip');

  await downloadFile(ADB_URL, zipPath);
  extractZip(zipPath, RESOURCES);

  unlinkSync(zipPath);

  if (!existsSync(ADB_EXE)) {
    throw new Error('ADB extraction failed - adb.exe not found');
  }
  console.log('ADB ready.\n');
}

async function downloadScrcpy() {
  if (existsSync(SCRCPY_EXE)) {
    console.log('scrcpy already exists, skipping download.');
    return;
  }

  console.log('Downloading scrcpy...');
  mkdirSync(SCRCPY_DIR, { recursive: true });
  const zipPath = join(RESOURCES, 'scrcpy.zip');

  await downloadFile(SCRCPY_URL, zipPath);
  extractZip(zipPath, RESOURCES);

  // scrcpy extracts to scrcpy-win64-v3.2/ subfolder, move contents to scrcpy/
  const extractedDir = join(RESOURCES, `scrcpy-win64-v${SCRCPY_VERSION}`);
  if (existsSync(extractedDir)) {
    for (const item of readdirSync(extractedDir)) {
      const src = join(extractedDir, item);
      const dst = join(SCRCPY_DIR, item);
      if (statSync(src).isDirectory()) {
        mkdirSync(dst, { recursive: true });
        execSync(`robocopy "${src}" "${dst}" /E /NFL /NDL /NJH /NJS`, { stdio: 'inherit' });
      } else {
        renameSync(src, dst);
      }
    }
    rmSync(extractedDir, { recursive: true, force: true });
  }

  unlinkSync(zipPath);

  if (!existsSync(SCRCPY_EXE)) {
    throw new Error('scrcpy extraction failed - scrcpy.exe not found');
  }
  console.log('scrcpy ready.\n');
}

async function main() {
  console.log('=== DroidBridge: Downloading Dependencies ===\n');

  mkdirSync(RESOURCES, { recursive: true });

  try {
    await downloadAdb();
    await downloadScrcpy();

    writeFileSync(join(RESOURCES, 'VERSIONS.json'), JSON.stringify({
      adb: 'latest',
      scrcpy: SCRCPY_VERSION,
      downloadedAt: new Date().toISOString(),
    }, null, 2));

    console.log('=== All dependencies ready! ===');
  } catch (err) {
    console.error('Failed to download dependencies:', err.message);
    process.exit(1);
  }
}

main();
