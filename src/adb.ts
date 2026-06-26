import { exec } from 'child_process';
import { promisify } from 'util';
import { BrowserWindow } from 'electron';
import { getSettings } from './settings';
import { getAdbPathAsync } from './bundled-paths';

// Increase maxBuffer for commands that produce large output (dumpsys can be large on some devices)
const execP = promisify(exec);
const execAsync = (cmd: string) => execP(cmd, { maxBuffer: 10 * 1024 * 1024 });

async function adbBinary() {
  return getAdbPathAsync();
}

function readContentField(line: string, field: string) {
  const match = line.match(new RegExp(`${field}=([^,]*)`));
  const value = match?.[1]?.trim() ?? '';
  return value === 'NULL' ? '' : value;
}

function normalizePhoneNumber(number: string) {
  const digits = number.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

async function readPhoneContacts(deviceId: string) {
  const adb = await adbBinary();
  const { stdout } = await execAsync(
    `${adb} -s ${deviceId} shell content query --uri content://com.android.contacts/data/phones --projection display_name:data1`
  );

  const seen = new Set<string>();
  return stdout
    .split('\n')
    .filter(line => line.includes('data1='))
    .map(line => {
      const name = readContentField(line, 'display_name') || 'Unknown';
      const number = readContentField(line, 'data1');
      return { name, number };
    })
    .filter(contact => {
      if (!contact.number) return false;
      const key = `${contact.name.toLowerCase()}-${normalizePhoneNumber(contact.number)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
export async function getConnectedDevice() {
  try {
    // Check if any device is connected
    const adb = await adbBinary();
    const { stdout: devicesOut } = await execAsync(`${adb} devices`);
    const lines = devicesOut.trim().split('\n').slice(1);
    const deviceLine = lines.find(l => l.includes('\tdevice'));

    if (!deviceLine) {
      if (lines.some(l => l.includes('unauthorized'))) {
        return { success: false, error: 'Device unauthorized. Check your phone and tap Allow.' };
      }
      return { success: false, error: 'No device found. Connect your phone via USB and enable USB Debugging.' };
    }

    const deviceId = deviceLine.split('\t')[0].trim();

    // Get device info — no findstr, parse in JS instead
    const [modelRes, versionRes, batteryRes, storageRes] = await Promise.all([
      execAsync(`${adb} -s ${deviceId} shell getprop ro.product.model`),
      execAsync(`${adb} -s ${deviceId} shell getprop ro.build.version.release`),
      execAsync(`${adb} -s ${deviceId} shell dumpsys battery`),
      execAsync(`${adb} -s ${deviceId} shell df /data`),
    ]);

    const rawModel = modelRes.stdout.trim();
    // Try to get marketing name, fall back to model code
    let model = rawModel;
    try {
      const { stdout: marketingName } = await execAsync(`${adb} -s ${deviceId} shell getprop ro.product.marketname`);
      if (marketingName.trim()) model = marketingName.trim();
    } catch {
      model = rawModel;
    }
    const androidVersion = versionRes.stdout.trim();

    // Parse battery — find "level:" line in JS
    const batteryLine = batteryRes.stdout
      .split('\n')
      .find(l => l.includes('level:'));
    const batteryMatch = batteryLine?.match(/level:\s*(\d+)/);
    const battery = batteryMatch ? parseInt(batteryMatch[1]) : 0;

    // Parse storage — find /data line in JS
    const storageLine = storageRes.stdout
      .split('\n')
      .find(l => l.includes('/data'));
    const storageParts = storageLine?.trim().split(/\s+/) ?? [];
    const totalKB = storageParts[1] ? parseInt(storageParts[1]) : 0;
    const usedKB = storageParts[2] ? parseInt(storageParts[2]) : 0;

    let storage = 'N/A';
    if (usedKB > 0 && totalKB > 0) {
      const usedGB = (usedKB / (1024 * 1024)).toFixed(1);
      const totalGB = (totalKB / (1024 * 1024)).toFixed(1);
      storage = `${usedGB}GB / ${totalGB}GB`;
    }

    return {
      success: true,
      device: {
        id: deviceId,
        model,
        androidVersion,
        battery,
        storage,
      }
    };

  } catch (e: any) {
    if (e.message?.includes('not recognized') || e.message?.includes('not found')) {
      return { success: false, error: 'ADB not found. Install Android Platform Tools and add to PATH.' };
    }
    return { success: false, error: 'Connection failed. ' + e.message };
  }
}

export async function getNotifications(deviceId: string) {
  try {
    const adb = await adbBinary();
    const { stdout, stderr } = await execAsync(`${adb} -s ${deviceId} shell dumpsys notification --noredact`);
    const rawOutput = (stdout ?? '') + (stderr ?? '');

    function cleanText(input: string) {
      if (!input) return '';
      let s = input.trim();
      // Remove wrappers like String (...), CharSequence (...)
      const m = s.match(/^\s*(?:String|CharSequence)\s*\(([\s\S]+)\)\s*$/);
      if (m && m[1]) s = m[1];
      // Remove surrounding quotes
      s = s.replace(/^"|"$/g, '').trim();
      // Collapse repeated whitespace and trim
      s = s.replace(/\s+/g, ' ').trim();
      return s;
    }

    const notifications: {
      id: string;
      pkg: string;
      app: string;
      title: string;
      body: string;
      time: string;
    }[] = [];

    const blocks = rawOutput.split(/NotificationRecord(?:\{|\()/);

    for (const block of blocks.slice(1)) {
      try {
        const pkgMatch = block.match(/pkg=([^\s,})]+)/);
        const pkg = pkgMatch?.[1] ?? 'unknown';
        let app = pkg.split('.').pop() ?? pkg;
        if (app === 'android') app = 'System';

        const titleMatch = block.match(/android\.title\s*=\s*(.+?)(?:\n|android\.)/s);
        const rawTitle = titleMatch?.[1]?.trim() ?? '';
        const title = cleanText(rawTitle);

        const bodyMatch = block.match(/android\.text\s*=\s*(.+?)(?:\n|android\.)/s);
        const rawBody = bodyMatch?.[1]?.trim() ?? '';
        const body = cleanText(rawBody);

        const timeMatch = block.match(/when=(\d+)/);
        const timeMs = timeMatch ? parseInt(timeMatch[1]) : Date.now();
        const time = new Date(timeMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        if ((title || body) && pkg !== 'unknown') {
          notifications.push({
            id: `${pkg}-${timeMs}`,
            pkg,
            app: app.charAt(0).toUpperCase() + app.slice(1),
            title,
            body,
            time,
          });
        }
      } catch {
        continue;
      }
    }

    const seen = new Set<string>();
    const unique = notifications.filter(n => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });

    return { success: true, notifications: unique.slice(0, 20), rawSnippet: rawOutput.slice(0, 2000) };
  } catch (e: any) {
    console.error('getNotifications error:', e?.message ?? e);
    const errSnippet = (e?.stderr ?? '').toString().slice(0, 2000);
    return { success: false, error: e.message ?? String(e), notifications: [], rawSnippet: errSnippet };
  }
}

export async function launchApp(deviceId: string, packageName: string) {
  try {
    const adb = await adbBinary();
    // Use monkey to start the launcher activity for the package
    await execAsync(`${adb} -s ${deviceId} shell monkey -p ${packageName} -c android.intent.category.LAUNCHER 1`);
    return { success: true };
  } catch (e: any) {
    console.error('launchApp error', e?.message ?? e);
    return { success: false, error: e?.message ?? String(e) };
  }
}

export async function dismissNotification(deviceId: string) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} shell service call notification 1`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function makeCall(deviceId: string, number: string) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} shell am start -a android.intent.action.CALL -d tel:${number}`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function acceptCall(deviceId: string) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} shell input keyevent 5`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function declineCall(deviceId: string) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} shell input keyevent 6`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function setSpeakerphone(deviceId: string) {
  const adb = await adbBinary();
  const commands = [
  `${adb} -s ${deviceId} shell cmd audio set-communication-device speaker`,
  `${adb} -s ${deviceId} shell cmd audio set-force-use communication speaker`,
  ];

  for (const command of commands) {
  try {
    await execAsync(command);
    return { success: true };
  } catch {
    continue;
  }
  }

  return {
    success: false,
    error: 'This Android version did not expose speaker control through ADB.',
  };
}

export async function toggleCallRecording(deviceId: string) {
  const adb = await adbBinary();
  const commands = [
    `${adb} -s ${deviceId} shell input keyevent KEYCODE_MEDIA_RECORD`,
    `${adb} -s ${deviceId} shell am broadcast -a android.intent.action.MEDIA_RECORD`,
  ];

  for (const command of commands) {
    try {
      await execAsync(command);
      return { success: true };
    } catch {
      continue;
    }
  }

  return {
    success: false,
    error: 'This phone does not expose native call recording through ADB. Use the phone dialer record button if it is available.',
  };
}

export async function restartAdb() {
  try {
    // Use two separate calls to avoid shell operator issues
    const adb = await adbBinary();
    await execAsync(`${adb} kill-server`);
    await execAsync(`${adb} start-server`);
    return { success: true };
  } catch (e: any) {
    console.error('restartAdb error', e?.message ?? e);
    return { success: false, error: e?.message ?? String(e) };
  }
}

export async function getCallLog(deviceId: string) {
  try {
    const adb = await adbBinary();
    const [{ stdout }, contacts] = await Promise.all([
      execAsync(`${adb} -s ${deviceId} shell content query --uri content://call_log/calls --projection number:date:type:duration`),
      readPhoneContacts(deviceId).catch(() => []),
    ]);

    const contactNames = new Map<string, string>();
    contacts.forEach(contact => {
      const key = normalizePhoneNumber(contact.number);
      if (key && !contactNames.has(key)) contactNames.set(key, contact.name);
    });

    const calls: { name: string; number: string; date: string; timestamp: number; type: string; duration: string }[] = [];
    const lines = stdout.split('\n').filter(l => l.includes('number='));

    for (const line of lines) {
      const number = readContentField(line, 'number') || 'Unknown';
      const dateMs = readContentField(line, 'date');
      const typeCode = readContentField(line, 'type');
      const duration = readContentField(line, 'duration') || '0';
      const timestamp = dateMs ? parseInt(dateMs) : 0;
      const name = contactNames.get(normalizePhoneNumber(number)) ?? '';

      const date = dateMs
        ? new Date(timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';

      const type = typeCode === '1' ? 'incoming' : typeCode === '2' ? 'outgoing' : 'missed';

      calls.push({ name, number, date, timestamp, type, duration });
    }

    return { success: true, calls: calls.sort((a, b) => b.timestamp - a.timestamp).slice(0, 20) };
  } catch (e: any) {
    return { success: false, error: e.message, calls: [] };
  }
}

export async function getContacts(deviceId: string) {
  try {
    const contacts = await readPhoneContacts(deviceId);
    return { success: true, contacts };
  } catch (e: any) {
    return { success: false, error: e.message, contacts: [] };
  }
}

export async function getStorageRoots(deviceId: string) {
  const fallback = [
    { label: 'Internal Storage', path: '/storage/emulated/0', available: true },
    { label: 'SD Card', path: '/sdcard', available: true },
  ];

  try {
    const adb = await adbBinary();
    const { stdout } = await execAsync(`${adb} -s ${deviceId} shell "ls -d /storage/* 2>/dev/null"`);
    const paths = stdout
      .split(/\r?\n/)
      .map(path => path.trim())
      .filter(Boolean);

    const externalPath = paths.find(path =>
      path !== '/storage/emulated' &&
      path !== '/storage/self' &&
      !path.startsWith('/storage/emulated/')
    );

    return {
      success: true,
      roots: [
        { label: 'Internal Storage', path: '/storage/emulated/0', available: true },
        { label: 'SD Card', path: externalPath ?? '/sdcard', available: true },
      ],
    };
  } catch (e: any) {
    return { success: false, error: e.message, roots: fallback };
  }
}

export async function listFiles(deviceId: string, path: string) {
  try {
    const adb = await adbBinary();
    const { stdout } = await execAsync(`${adb} -s ${deviceId} shell ls -la "${path}"`);
    const lines = stdout.trim().split('\n').filter(l => !l.startsWith('total'));

    const files = lines.map(line => {
      const parts = line.trim().split(/\s+/);
      const isDir = line.startsWith('d');
      const name = parts.slice(7).join(' ');
      const size = parts[4] ?? '0';
      return { name, isDir, size: parseInt(size) || 0, path: `${path}/${name}` };
    }).filter(f => f.name && f.name !== '.' && f.name !== '..');

    return { success: true, files };
  } catch (e: any) {
    return { success: false, error: e.message, files: [] };
  }
}

export async function pullFile(deviceId: string, remotePath: string, localPath: string, win: BrowserWindow) {
  try {
    const adb = await adbBinary();
    await new Promise<void>((resolve, reject) => {
      const proc = exec(`${adb} -s ${deviceId} pull "${remotePath}" "${localPath}"`);
      proc.on('close', (code: number) => code === 0 ? resolve() : reject(new Error('Pull failed')));
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function pushFile(deviceId: string, localPath: string, remotePath: string, win: BrowserWindow) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} push "${localPath}" "${remotePath}"`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteFile(deviceId: string, remotePath: string) {
  try {
    const adb = await adbBinary();
    await execAsync(`${adb} -s ${deviceId} shell rm -rf "${remotePath}"`);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
