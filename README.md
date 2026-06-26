<div align="center">

# 🔷 DroidBridge

### Your Android, On Your Desktop

**Control, mirror, and interact with your Android phone from your Windows laptop.**

No Microsoft account required. No bloat. Just your phone, right where you work.

[![Release](https://img.shields.io/github/v/release/halo-sun/DroidBridge?style=flat-square&color=3b82f6)](https://github.com/halo-sun/DroidBridge/releases)
[![License](https://img.shields.io/github/license/halo-sun/DroidBridge?style=flat-square&color=22c55e)](LICENSE)
[![Stars](https://img.shields.io/github/stars/halo-sun/DroidBridge?style=flat-square&color=f59e0b)](https://github.com/halo-sun/DroidBridge/stargazers)
[![Downloads](https://img.shields.io/github/downloads/halo-sun/DroidBridge/total?style=flat-square&color=ef4444)](https://github.com/halo-sun/DroidBridge/releases)

<br>

<img src="public/icon.svg" width="120" alt="DroidBridge Icon">

</div>

---

## ✨ What is DroidBridge?

DroidBridge is a desktop app that connects to your Android phone via ADB (USB or WiFi) and gives you a clean, unified interface for:

| Feature | Description |
|---------|-------------|
| 📱 **Screen Mirror** | See and control your phone screen directly from your laptop |
| 🔔 **Notifications** | View, dismiss, and manage notifications in real-time |
| 📞 **Calls** | Make, accept, and decline calls with a built-in dialpad |
| 📁 **File Manager** | Browse, upload, download, and delete files between devices |

---

## 🚀 Quick Start

### Download

Grab the latest installer from [**Releases**](https://github.com/halo-sun/DroidBridge/releases/latest) — just run it and you're set.

### From Source

```bash
# Clone the repo
git clone https://github.com/halo-sun/DroidBridge.git
cd DroidBridge

# Install dependencies
npm install

# Start the app
npm start
```

### Prerequisites

DroidBridge bundles ADB and scrcpy automatically — no extra setup needed. Just:

1. Enable **Developer Options** on your Android phone (tap Build Number 7 times)
2. Enable **USB Debugging**
3. Connect via USB and tap **Allow** on your phone

---

## 🖥️ Features

### Screen Mirror
Mirror your phone screen in a separate window. Pause, resume, fullscreen, and rotate — all from your laptop.

### Notifications
Real-time notification feed with auto-refresh. See who's messaging you without picking up your phone.

### Calls
Full dialpad with contact search. Accept incoming calls or make outgoing ones — complete with call history.

### File Manager
Browse your phone's storage, transfer files with progress tracking, and manage folders — all through a clean file explorer.

### Settings
Configure ADB/scrcpy paths, mirror resolution, notification intervals, theme, and more.

---

## 🎨 Built With

| Technology | Purpose |
|------------|---------|
| **Electron** | Desktop app framework |
| **React 18** | UI components |
| **TypeScript** | Type safety |
| **Tailwind CSS** | Styling |
| **Framer Motion** | Animations |
| **Zustand** | State management |
| **Lucide React** | Icons |
| **Sonner** | Toast notifications |

---

## 📸 Screenshots

<div align="center">

*Coming soon — screenshots of the mirror panel, notifications, dialpad, and file manager.*

</div>

---

## 🏗️ Architecture

```
DroidBridge/
├── src/
│   ├── index.ts              # Electron main process
│   ├── App.tsx               # Root layout + navigation
│   ├── preload.ts            # Context bridge (IPC)
│   ├── adb.ts                # ADB command wrappers
│   ├── scrcpy.ts             # Screen mirroring
│   ├── settings.ts           # User preferences
│   ├── bundled-paths.ts      # Smart dependency detection
│   ├── components/
│   │   ├── panels/           # Feature panels
│   │   └── ui/               # Reusable UI components
│   ├── store/                # Zustand state
│   └── lib/                  # Utilities
├── scripts/
│   ├── download-deps.mjs     # ADB + scrcpy downloader
│   └── gen-icon.mjs          # Icon generator
└── .github/workflows/
    └── release.yml           # Auto-build on tag
```

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📋 Roadmap

- [x] Screen mirroring via scrcpy
- [x] Notification management
- [x] Call handling (make/accept/decline)
- [x] File transfer with progress
- [x] Dark/Light theme
- [x] USB + WiFi ADB support
- [ ] SMS/Messaging interface (v2)
- [ ] App launching from desktop (v2)
- [ ] macOS/Linux support (v2)
- [ ] Wireless setup without USB pairing (v2)

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Made with ❤️ for people who live on their laptops**

⭐ Star this repo if you find it useful!

</div>
