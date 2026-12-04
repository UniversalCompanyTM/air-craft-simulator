# Air Craft — Android Build & Publishing Guide

## Prerequisites (already on this machine)
- Android SDK: `C:\Users\USER\dev\android-sdk` (android-35, build-tools 35.0.0, adb)
- JDK 17: `C:\Users\USER\dev\jdk\jdk-17.0.20.1+1`
- Capacitor 6.1.2

Set these env vars in a new shell (or export them):
```powershell
$env:ANDROID_HOME="C:\Users\USER\dev\android-sdk"
$env:JAVA_HOME="C:\Users\USER\dev\jdk\jdk-17.0.20.1+1"
```

## 1. Build a debug APK (quick install on your phone)
```powershell
cd C:\Users\USER\aircraft\apps\web
npm run cap:build:apk
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

Install it on your phone:
```powershell
adb install -r .\android\app\build\outputs\apk\debug\app-debug.apk
```
(Enable "Install unknown apps" for your device, or use a USB debug connection.)

## 2. Build a release AAB (for Google Play Store)
A release build needs a **keystore** for signing.

```powershell
# Create a keystore (do this once; keep the .jks file + password safe)
keytool -genkeypair -v -keystore aircraft-release.jks -keyalg RSA -keysize 2048 -alias aircraft -validity 10000

# Add signing config to android/app/build.gradle (see below), then:
cd android; .\gradlew.bat bundleRelease
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`

Upload the `.aab` to the [Google Play Console](https://play.google.com/console) under
**Universal Company™ → 4657209058500455622 → Create app**.

### `android/app/build.gradle` signing block (release)
```gradle
android {
  ...
  signingConfigs {
    release {
      storeFile file("aircraft-release.jks")
      storePassword "YOUR_KS_PASS"
      keyAlias "aircraft"
      keyPassword "YOUR_KEY_PASS"
    }
  }
  buildTypes {
    release {
      signingConfig signingConfigs.release
      minifyEnabled true
      proguardFiles getDefaultProguardFile('proguard-android-optimize.txt')
    }
  }
}
```

> ⚠️ For a Play Store submission you also need a **signing key that survives the
> app's lifetime** and a Play App Signing key pair. See "Publishing checklist" below.

## 3. Firebase config (auth + Firestore + cert minting)
1. Create a Firebase project named **`aircraft`** (dedicated, per plan).
2. Add a **Web app**, copy the `firebaseConfig` block.
3. Put it in `apps/web/.env` (copy from `.env.example`):
   ```
   VITE_FIREBASE_API_KEY=AIza...
   VITE_FIREBASE_AUTH_DOMAIN=aircraft.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=aircraft
   VITE_FIREBASE_STORAGE_BUCKET=aircraft.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_GOOGLE_MAPS_API_KEY=...   # optional: real-world Google tiles
   ```
4. Enable **Google sign-in** in Firebase Auth; create a **Firestore** database.
5. `npm run dev:web` to test; `npm run cap:build:apk` for the APK.

## 4. Universal Company™ branding
- Package id: `com.universalcompany.aircraft`
- App label: "Air Craft"
- Theme: Universal blue (`#1d4ed8`) + cockpit cyan accent (`#38d5ff`) — see
  `android/app/src/main/res/values/colors.xml`.
- Launcher icon: the "U" mark — drop a 512×512 PNG into
  `android/app/src/main/res/mipmap-*/ic_launcher.png` (and `_round`).

## Publishing checklist (Google Play)
- [ ] Signed release AAB
- [ ] App content rating questionnaire (it's an educational simulator)
- [ ] Play Store listing (title, description, screenshots, icon)
- [ ] Data safety: what data is collected (Firebase auth, flight progress)
- [ ] Target API 35; min API 23 (Android 6+)
- [ ] Play App Signing enabled
