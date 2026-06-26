# GitHub Copilot Instructions — DroidBridge

You are an expert Electron + React + TypeScript developer with a strong eye for UI/UX design.
This project is a desktop app called DroidBridge that interfaces with Android phones via ADB and scrcpy.

---

## Project Stack
- Electron 28 (main process: Node.js, renderer process: React)
- React 18 + TypeScript
- Tailwind CSS v3
- shadcn/ui (base components)
- Framer Motion (animations)
- Zustand (state management)
- Lucide React (icons)
- adbkit (ADB interface)

---

## UI/UX Rules — ALWAYS follow these
/
## Theme & Colors
- Default: dark mode. Background #09090b, Surface #18181b, Surface2 #27272a
- Border: 1px solid rgba(255,255,255,0.08)
- Accent: #3b82f6 (blue), Accent hover: #2563eb
- Success: #22c55e, Warning: #f59e0b, Error: #ef4444
- Text primary: #fafafa, Text muted: #a1a1aa
- Light mode: Background #ffffff, Surface #f4f4f5, same accent

### Glassmorphism Cards
Always use this recipe for panels and cards:
```css
background: rgba(24, 24, 27, 0.6);
backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.08);
border-radius: 12px;
box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
```

### Typography
- UI Font: Inter (all labels, body, navigation)
- Mono Font: JetBrains Mono (file paths, device info, ADB output, IP addresses)
- Panel headings: text-xl font-semibold
- Body/list items: text-sm
- Muted info: text-xs text-muted

### Spacing
- Use 8px grid: 4, 8, 12, 16, 24, 32, 48px
- Sidebar width: 56px (icon-only)
- Panel padding: 24px

### Animations (Framer Motion)
- Panel enter: opacity 0→1, x: -8→0, duration 200ms ease-in-out
- Notification slide in: x: 100→0, duration 250ms
- Incoming call pulse: scale 1→1.05→1, 1s infinite
- Button hover: scale 1.02, 150ms
- Sidebar icon hover: translateX 2px + color shift to accent

### Components
- Use shadcn/ui for ALL base components (Button, Card, Input, Dialog, Badge, ScrollArea)
- Never use raw HTML buttons or inputs — always shadcn
- Never use inline styles — always Tailwind classes
- Always add loading skeleton states for async data
- Always add empty states with helpful messages
- Always add error states with actionable instructions

### Interactions
- Every button needs hover + active + focus states
- Clickable cards: hover border brightens to rgba(255,255,255,0.15)
- Destructive actions (delete, decline call): red accent #ef4444
- Positive actions (accept call, connect): green accent #22c55e

---

## Architecture Rules

### IPC Communication
- All ADB commands run in main process only
- Use ipcMain/ipcRenderer for all frontend ↔ backend calls
- Never run child_process in renderer
- Always handle errors in IPC handlers and send error back to renderer

### State Management
- Use Zustand for global state (device, notifications, calls, files)
- Keep component local state minimal
- Always handle loading, error, and empty states in store

### File Structure
- Components go in src/renderer/components/
- Panel components go in src/renderer/components/panels/
- shadcn components go in src/renderer/components/ui/
- ADB logic goes in src/main/adb.ts
- scrcpy logic goes in src/main/scrcpy.ts

---

## Tone of UI Copy
- Short, direct labels (not "Submit" — use "Send", "Connect", "Transfer")
- Error messages explain what went wrong + how to fix it
- Empty states invite action ("Connect your phone to get started")
- Never use vague messages like "Something went wrong"
