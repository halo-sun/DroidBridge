# PRD — DroidBridge
> A desktop interface to control, mirror, and interact with your Android phone from your Windows laptop using ADB and scrcpy.

---

## 1. Project Overview

**Project Name:** DroidBridge  
**Type:** Desktop Application (Windows-first)  
**Stack:** Electron + React + TypeScript + Tailwind CSS + shadcn/ui  
**Builder:** VS Code with GitHub Copilot + Codex + Antigravity CLI  
**Version:** 1.0.0 MVP

### Problem Statement
Managing an Android phone while working on a laptop requires constantly switching between devices — checking notifications, answering calls, accessing files. DroidBridge brings your phone's core functions into a clean desktop interface so you never have to pick up your phone while working.

### Solution
A desktop Electron app that connects to an Android device over ADB (USB or WiFi), providing a unified panel for screen mirroring, notifications, calls, and file access — all in one window on your laptop.

---

## 2. Goals & Non-Goals

### Goals
- Mirror Android screen on the laptop display via scrcpy
- View and dismiss real-time notifications
- Make, accept, and decline phone calls from the laptop
- Browse and transfer files between phone and laptop
- USB and WiFi ADB connection support
- Light/Dark mode toggle
- Clean, fast, native-feeling desktop UI

### Non-Goals (v1.0)
- iOS support
- SMS/messaging interface (v2)
- App launching from desktop (v2)
- Cross-platform (macOS/Linux) support (v2)
- Wireless setup without initial USB pairing (v2)

---

## 3. Target User

- Students and developers who work long hours on a laptop
- People who want a Phone Link alternative that works on any Windows machine without a Microsoft account
- Power users who already use ADB and want a GUI on top of it

---

## 4. Core Features

### 4.1 Device Connection
- Detect connected Android device over USB via ADB
- Option to switch to WiFi ADB after initial USB connection
- Connection status indicator (connected / disconnected / pairing)
- Auto-reconnect on device reattach
- Device info display: model name, battery %, Android version, storage used

### 4.2 Screen Mirror
- Launch scrcpy in an embedded panel within the app window
- Mirror controls: pause, resume, fullscreen, rotate
- Resolution and bitrate selector (Low / Medium / High)
- Touch passthrough — click on the mirror to interact with phone

### 4.3 Notifications
- Pull active notifications from device via ADB shell
- Display sender, app icon, title, and body
- Dismiss individual notifications from laptop
- Clear all notifications button
- Auto-refresh every 5 seconds
- Notification badge count on sidebar icon

### 4.4 Calls
- Display incoming call with caller ID + accept / decline buttons
- Make outgoing calls by typing a number or name (uses ADB am start intent)
- Active call timer display
- End call button
- Call history log (last 20 calls, pulled from ADB)

### 4.5 File Manager
- Browse phone storage (Internal Storage + SD Card)
- Upload files from laptop to phone (adb push)
- Download files from phone to laptop (adb pull)
- Delete files on phone
- Progress bar for file transfers
- Common folders as quick access: Downloads, DCIM, Documents, WhatsApp

---

## 5. App Structure & Navigation

```
DroidBridge Window
├── Titlebar (custom, draggable) — Logo | Device name + status | Theme toggle | Minimize/Max/Close
├── Sidebar (left, icon nav)
│   ├── Screen Mirror
│   ├── Notifications (badge)
│   ├── Calls
│   ├── Files
│   └── Settings
└── Main Panel (right, changes per tab)
    ├── Mirror Panel — scrcpy embedded view
    ├── Notifications Panel — notification list
    ├── Calls Panel — dialpad + call log
    ├── Files Panel — file explorer
    └── Settings Panel — connection, theme, scrcpy options
```

---

## 6. Technical Architecture

### Frontend
- **Framework:** React 18 + TypeScript
- **Styling:** Tailwind CSS v3
- **Components:** shadcn/ui (base) + magicui (hero/animated elements)
- **Animations:** Framer Motion
- **State Management:** Zustand
- **Icons:** Lucide React

### Backend (Electron Main Process)
- **Runtime:** Node.js via Electron
- **ADB Interface:** `adbkit` npm package + raw `child_process` for shell commands
- **scrcpy:** spawned as child process via `child_process.spawn`
- **File Transfer:** `adb push` / `adb pull` via child_process with progress parsing
- **IPC:** Electron `ipcMain` / `ipcRenderer` for frontend ↔ backend communication

### Key npm Packages
```json
{
  "electron": "^28.0.0",
  "react": "^18.0.0",
  "typescript": "^5.0.0",
  "tailwindcss": "^3.0.0",
  "framer-motion": "^11.0.0",
  "zustand": "^4.0.0",
  "adbkit": "^3.0.0",
  "lucide-react": "^0.400.0",
  "electron-builder": "^24.0.0"
}
```

### ADB Commands Reference (per feature)
```bash
# Device info
adb shell getprop ro.product.model
adb shell dumpsys battery | grep level

# Notifications
adb shell dumpsys notification --noredact

# Calls — make outgoing
adb shell am start -a android.intent.action.CALL -d tel:XXXXXXXXXX

# Calls — decline incoming
adb shell input keyevent 6

# Calls — accept incoming
adb shell input keyevent 5

# File listing
adb shell ls /sdcard/

# File transfer
adb push <local> <remote>
adb pull <remote> <local>

# Screen mirror (scrcpy)
scrcpy --window-title DroidBridge --no-window (for embedded)
```

---

## 7. Screen Designs (Wireframes)

### Main Layout
```
┌─────────────────────────────────────────────────────┐
│  🔷 DroidBridge   [Pixel 7 Pro ●]     [🌙] [─][□][×]│
├──────┬──────────────────────────────────────────────┤
│  📱  │                                              │
│  🔔  │         [ MAIN CONTENT PANEL ]              │
│  📞  │                                              │
│  📁  │                                              │
│  ⚙️  │                                              │
└──────┴──────────────────────────────────────────────┘
```

### Notifications Panel
```
┌──────────────────────────────────┐
│ Notifications           [Clear All]│
├──────────────────────────────────┤
│ [WhatsApp icon] WhatsApp          │
│ Macha: bro check this out    [×] │
│ 2 min ago                        │
├──────────────────────────────────┤
│ [Gmail icon] Gmail                │
│ New message from Prof Rajan  [×] │
│ 5 min ago                        │
└──────────────────────────────────┘
```

### Calls Panel
```
┌──────────────────────────────────┐
│ Calls                            │
├──────────────────────────────────┤
│  ┌─────────────────────────┐     │
│  │   [ 9 8 7 6 5 4 3 2 1 ]│     │
│  │   [1][2][3]             │     │
│  │   [4][5][6]             │     │
│  │   [7][8][9]             │     │
│  │   [*][0][#]             │     │
│  │      [📞 Call]          │     │
│  └─────────────────────────┘     │
│                                  │
│  Recent Calls                    │
│  📞 Amma        Today 10:30 AM   │
│  📞 Unknown     Yesterday        │
└──────────────────────────────────┘
```

---

## 8. Design Reference

### Visual Style
- **Primary inspiration:** Windows 11 Phone Link (layout + productivity feel) + glassmorphism dark panels
- **Secondary reference:** Bezel app (phone mirror frame), Raycast (notification panel UX)

### Color Palette
```
Background:     #09090b  (near black)
Surface:        #18181b  (card/panel bg)
Surface 2:      #27272a  (input bg, hover)
Border:         rgba(255,255,255,0.08)
Accent:         #3b82f6  (blue — techy, clean)
Accent hover:   #2563eb
Success:        #22c55e
Warning:        #f59e0b
Error:          #ef4444
Text primary:   #fafafa
Text muted:     #a1a1aa
```

### Typography
```
UI Font:        Inter (all labels, body, nav)
Mono Font:      JetBrains Mono (device info, file paths, ADB output)
Display size:   text-2xl font-semibold (panel headings)
Body size:      text-sm (notification text, file names)
```

### Glassmorphism Recipe
```css
background: rgba(24, 24, 27, 0.6);
backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.08);
border-radius: 12px;
box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
```

### Animation Rules
```
Panel transitions:    Framer Motion, 200ms ease-in-out
Notification slide:   slideInRight, 250ms
Call incoming pulse:  ring animation, 1s infinite
Button hover:         scale(1.02), 150ms
Sidebar icon hover:   translateX(2px) + color shift
```

### Component Library
- **Base:** shadcn/ui
- **Animated extras:** magicui (for connection status animations)
- **Icons:** Lucide React

### Light Mode
- Background: `#ffffff`, Surface: `#f4f4f5`, Border: `rgba(0,0,0,0.08)`
- Same accent blue, same typography

---

## 9. Settings Panel

- ADB path override (if not in system PATH)
- scrcpy path override
- Default resolution for mirroring
- Notification refresh interval
- Default download folder for file transfers
- Theme toggle (Light / Dark)
- WiFi ADB IP + port input
- "Restart ADB server" button

---

## 10. Error States

| Situation | Message shown |
|---|---|
| No device connected | "No device found. Connect your phone via USB and enable USB Debugging." |
| ADB not installed | "ADB not found. Install Android Platform Tools and add to PATH." |
| scrcpy not installed | "scrcpy not found. Download it from github.com/Genymobile/scrcpy" |
| Device unauthorized | "Device unauthorized. Check your phone and tap Allow." |
| WiFi ADB failed | "Could not connect over WiFi. Make sure phone and laptop are on the same network." |

---

## 11. Development Phases

### Phase 1 — Setup + Connection (Week 1)
- Electron + React + TypeScript boilerplate
- ADB detection and device connection
- Device info display
- Sidebar navigation shell

### Phase 2 — Screen Mirror (Week 1-2)
- scrcpy process spawning
- Embed mirror in panel
- Mirror controls (pause, fullscreen, rotate)

### Phase 3 — Notifications (Week 2)
- ADB notification polling
- Notification list UI
- Dismiss + clear all

### Phase 4 — Calls (Week 2-3)
- Incoming call detection
- Accept / decline via ADB
- Outgoing call dialpad
- Call history

### Phase 5 — File Manager (Week 3)
- ADB file listing
- Upload / download with progress
- Common folders quick access

### Phase 6 — Polish (Week 4)
- Light/dark mode toggle
- Error states
- Settings panel
- App icon + build with electron-builder

---

## 12. Prerequisites (Install before starting)

```bash
# 1. Android Platform Tools (ADB)
# Download from: https://developer.android.com/tools/releases/platform-tools
# Add to Windows PATH

# 2. scrcpy
# Download from: https://github.com/Genymobile/scrcpy/releases
# Add to Windows PATH

# 3. Node.js 18+
# Download from: https://nodejs.org

# 4. Verify installs
adb --version
scrcpy --version
node --version
```

### Android Phone Setup
1. Enable Developer Options (tap Build Number 7 times)
2. Enable USB Debugging
3. Connect via USB → tap "Allow" on phone when prompted

---

## 13. Folder Structure

```
droidbridge/
├── .github/
│   └── copilot-instructions.md     ← Copilot UI/UX rules
├── .cursorrules                     ← Cursor rules (if switching)
├── src/
│   ├── main/                        ← Electron main process
│   │   ├── index.ts                 ← App entry, window creation
│   │   ├── adb.ts                   ← All ADB command wrappers
│   │   ├── scrcpy.ts                ← scrcpy process manager
│   │   └── ipc.ts                   ← IPC handlers
│   ├── renderer/                    ← React frontend
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── TitleBar.tsx
│   │   │   ├── panels/
│   │   │   │   ├── MirrorPanel.tsx
│   │   │   │   ├── NotificationsPanel.tsx
│   │   │   │   ├── CallsPanel.tsx
│   │   │   │   ├── FilesPanel.tsx
│   │   │   │   └── SettingsPanel.tsx
│   │   │   └── ui/                  ← shadcn components
│   │   ├── store/                   ← Zustand state
│   │   │   ├── deviceStore.ts
│   │   │   ├── notificationStore.ts
│   │   │   └── callStore.ts
│   │   └── styles/
│   │       └── globals.css
├── public/
│   └── icon.png
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── electron-builder.json
```
