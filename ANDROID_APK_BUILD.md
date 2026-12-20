# Exporting **haydi 3d** as an Android & Android TV APK

This project is pre-configured with Capacitor (`capacitor.config.ts`) and an Android TV Leanback + Mobile manifest (`android/app/src/main/AndroidManifest.xml`).

## Prerequisites
- Node.js 20+
- Android Studio (with Android SDK Platform 34+ & JDK 17)

## Build Steps

1. Build the production web bundle:
   ```bash
   npm run build
   ```

2. Initialize and sync the Android Capacitor project (preserve the custom `AndroidManifest.xml` & `res/values/`):
   ```bash
   npx cap add android
   npx cap sync android
   ```

3. Generate a Debug APK (for sideloading onto Android phones & Android TV):
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   Output: `android/app/build/outputs/apk/debug/app-debug.apk`

4. Generate a Signed Release APK:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   Or open the `android/` folder in Android Studio and select **Build > Generate Signed Bundle / APK**.

## Installing on Android TV via ADB
```bash
adb connect <TV_IP_ADDRESS>:5555
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
