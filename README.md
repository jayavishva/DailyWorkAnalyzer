# Daily Work Analyzer — Complete Build Guide

## 📁 Folder Structure

```
DailyWorkAnalyzer/
├── index.html              ← Main app (single HTML shell)
├── manifest.json           ← PWA manifest
├── sw.js                   ← Service Worker (offline)
├── capacitor.config.ts     ← Capacitor APK config
├── package.json            ← Node dependencies
├── css/
│   ├── main.css            ← All styles (design system)
│   └── animations.css      ← All keyframes & motion
├── js/
│   ├── storage.js          ← LocalStorage abstraction
│   ├── sleep.js            ← Sleep tracker module
│   ├── tasks.js            ← Task management module
│   ├── timer.js            ← Focus timer module
│   ├── report.js           ← Score, charts, reflection
│   ├── settings.js         ← User settings module
│   └── app.js              ← Navigation & boot
└── assets/
    └── icons/              ← App icons (add your own)
        ├── icon-72.png
        ├── icon-96.png
        ├── icon-128.png
        ├── icon-144.png
        ├── icon-152.png
        ├── icon-192.png
        ├── icon-384.png
        └── icon-512.png
```

---

## 🖥️ Run Locally (No Build Required)

### Option A — Direct Browser (Fastest)
Just open `index.html` in Chrome/Firefox:
```
# macOS/Linux
open index.html

# Or drag into browser
```
> Note: Service Worker won't work via file:// — use a local server for full PWA features.

### Option B — Local Dev Server (Recommended)
```bash
# Requires Node.js 16+
cd DailyWorkAnalyzer

# Install serve (one-time)
npm install -g serve

# Start server
serve . -p 3000

# Open in browser
# http://localhost:3000
```

### Option C — Python Server
```bash
cd DailyWorkAnalyzer
python3 -m http.server 3000
# Open: http://localhost:3000
```

### Option D — VS Code Live Server
1. Install "Live Server" extension
2. Right-click `index.html` → "Open with Live Server"

---

## 📱 Convert to Android APK — Step by Step

### PREREQUISITES
Install these before starting:
```bash
# 1. Node.js (v16 or higher)
# Download from: https://nodejs.org

# 2. Java JDK 17
# Download from: https://adoptium.net

# 3. Android Studio
# Download from: https://developer.android.com/studio
# After installing, open Android Studio and:
#   - Install Android SDK (API 33+)
#   - Accept all SDK licenses
#   - Install Android Build Tools

# Verify installations:
node --version      # should show v16+
java --version      # should show 17+
```

---

### STEP 1 — Install Capacitor
```bash
cd DailyWorkAnalyzer
npm install
```

---

### STEP 2 — Initialize Capacitor
```bash
npx cap init "Daily Work Analyzer" "com.dailyworkanalyzer.app" --web-dir .
```

---

### STEP 3 — Add Android Platform
```bash
npx cap add android
```
This creates an `android/` folder with a native Android project.

---

### STEP 4 — Sync Web Assets to Android
```bash
npx cap sync android
```
Run this every time you change HTML/CSS/JS files.

---

### STEP 5 — Set Android SDK Path
```bash
# macOS/Linux — add to ~/.bashrc or ~/.zshrc:
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools

# Windows (PowerShell):
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path += ";$env:ANDROID_HOME\platform-tools"
```

---

### STEP 6 — Build Debug APK
```bash
cd android
./gradlew assembleDebug

# Windows:
gradlew.bat assembleDebug
```

Output APK location:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

---

### STEP 7 — Install on Device / Emulator
```bash
# Connect Android device via USB (enable Developer Options + USB Debugging)
# Or start Android Studio emulator first

# Install APK
adb install android/app/build/outputs/apk/debug/app-debug.apk

# Or just transfer APK to phone and open it
```

---

### STEP 8 — Build Release APK (for distribution)
```bash
# Generate keystore (one-time)
keytool -genkey -v -keystore dwa-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias dwa-key

# Add signing config to android/app/build.gradle:
# (inside android { ... })
signingConfigs {
    release {
        storeFile file('../../dwa-release.jks')
        storePassword 'YOUR_STORE_PASSWORD'
        keyAlias 'dwa-key'
        keyPassword 'YOUR_KEY_PASSWORD'
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt')
    }
}

# Build release APK
cd android
./gradlew assembleRelease
```

Output:
```
android/app/build/outputs/apk/release/app-release.apk
```

---

### ALTERNATIVE: Apache Cordova

If you prefer Cordova over Capacitor:
```bash
# Install Cordova
npm install -g cordova

# Create project
cordova create DWAApp com.dailyworkanalyzer.app "Daily Work Analyzer"
cd DWAApp

# Copy your web files
cp -r ../DailyWorkAnalyzer/* www/

# Add Android platform
cordova platform add android

# Build APK
cordova build android

# Run on device
cordova run android
```

Debug APK location:
```
platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 🎨 App Icons

Generate icons from a single 1024×1024 PNG using:
```bash
# Option 1: Online tool
# https://icon.kitchen — upload 1024px PNG, download Android icons

# Option 2: ImageMagick
for size in 72 96 128 144 152 192 384 512; do
  convert your-icon-1024.png -resize ${size}x${size} assets/icons/icon-${size}.png
done

# Place icons in: assets/icons/
```

Copy icons to Android project:
```bash
# After generating icons, copy to Android resources
cp assets/icons/icon-192.png android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
```

---

## ✅ Final Testing Checklist

### Functionality
- [ ] Splash screen loads and disappears after ~2 seconds
- [ ] All 5 bottom nav tabs switch correctly
- [ ] Date and greeting update correctly

### Home Dashboard
- [ ] Wake/sleep time inputs save and restore
- [ ] Consistency score calculates
- [ ] Task preview shows today's tasks
- [ ] Focus time displays correctly
- [ ] Quick stats update in real-time

### Tasks Page
- [ ] Add task with name, priority, estimated time
- [ ] Task checkbox toggles completion
- [ ] Edit task modal opens, saves changes
- [ ] Delete task removes it with animation
- [ ] Filter tabs (All/Pending/Done/High) work
- [ ] Completion ring updates correctly
- [ ] Progress bar updates on home page

### Focus Timer Page
- [ ] Free mode: timer counts up indefinitely
- [ ] Pomodoro mode: 25-minute countdown, auto-stops
- [ ] Custom mode: user-set duration works
- [ ] Start/Stop/Reset buttons work correctly
- [ ] Sessions under 1 minute are not saved
- [ ] Session history displays newest first
- [ ] Total focus badge updates after each session
- [ ] Beep sound plays when Pomodoro completes

### Report Page
- [ ] Time wasted input saves
- [ ] Calculate Score button computes 0–100 score
- [ ] Score breakdown shows sub-scores
- [ ] Weekly chart renders with bars
- [ ] Reflection fields save and restore
- [ ] Past reflections list shows previous days
- [ ] Metrics grid shows correct values

### Settings Page
- [ ] Name saves and appears in greeting
- [ ] Focus goal affects score calculation
- [ ] Export JSON downloads a file
- [ ] Clear Today resets daily data
- [ ] Factory Reset clears everything

### Offline / PWA
- [ ] App loads without internet (after first visit)
- [ ] All data persists across browser refreshes
- [ ] Service Worker installs successfully (check DevTools → Application → Service Workers)
- [ ] LocalStorage data visible in DevTools → Application → Local Storage

### Mobile / Android
- [ ] No horizontal overflow/scroll
- [ ] Bottom nav is tappable on small screens
- [ ] Time inputs work on mobile keyboards
- [ ] No zoom on input focus
- [ ] Back button navigates to home
- [ ] App installs as PWA (Add to Home Screen)
- [ ] APK installs and runs on Android 7+

---

## 🔧 Troubleshooting

**Fonts not loading offline:**
Add fonts to service worker ASSETS array, or use system fonts as fallback.

**`adb` not found:**
Add Android platform-tools to PATH (see Step 5).

**Gradle build fails:**
```bash
cd android
./gradlew clean
./gradlew assembleDebug --stacktrace
```

**White screen on Android:**
Check `capacitor.config.ts` `webDir` points to correct folder.

**LocalStorage not persisting:**
Ensure you're not in Private/Incognito mode. Check storage quota.

---

## 📊 Score Algorithm (Reference)

```
Daily Score (0–100) =
  Task Completion   (0–35 pts)  = (done/total) × 35
  Focus Hours       (0–35 pts)  = min(actual/goal, 1) × 35
  Sleep Consistency (0–20 pts)  = consistencyScore/100 × 20
  Time Wasted       (0–10 pts)  = -min(wasteHours × 2, 10)
```

Score Labels:
- 90–100: Outstanding Day 🏆
- 75–89: Great Performance 🌟
- 60–74: Good Progress 👍
- 45–59: Room for Improvement 📈
- 30–44: Tough Day — Keep Going 💪
- 0–29: Fresh Start Tomorrow 🌅
