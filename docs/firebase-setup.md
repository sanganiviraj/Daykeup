# Firebase Crashlytics setup (Android) — click by click

The app already contains the code (`@react-native-firebase/app`, `@react-native-firebase/crashlytics`, the Gradle plugins).
The only thing missing is **your** `google-services.json`. Until you add it, the app builds and runs normally with Crashlytics switched off
(the Gradle build prints "google-services.json not found: Crashlytics is disabled").

## 1. Create the Firebase project
1. Open <https://console.firebase.google.com> and sign in with the Google account that should own the project.
2. Click **Create a project** (or **Add project**).
3. Project name: `Dayekup` → **Continue**.
4. Google Analytics: you can switch it **off** (Crashlytics works without it; fewer data-safety questions). Click **Create project**, then **Continue**.

## 2. Add the Android app
1. On the project overview click the **Android icon** (**Add app → Android**).
2. **Android package name:** `com.dayekup` (must match exactly; it is `applicationId` in `android/app/build.gradle`).
3. App nickname: `Dayekup Android` (optional).
4. **Debug signing certificate SHA-1:** leave empty (not needed for Crashlytics).
5. Click **Register app**.
6. Click **Download google-services.json**.
7. Move the file to **`android/app/google-services.json`** (next to `android/app/build.gradle`).
   It is already in `.gitignore`; do not commit it and do not paste it into chats.
8. In the wizard click **Next** through the "Add Firebase SDK" step (already done in the code) and **Continue to console**.

## 3. Turn on Crashlytics
1. In the left menu: **Build → Crashlytics** (or **Release & Monitor → Crashlytics**).
2. Click **Enable Crashlytics**.
3. The page says "Waiting for your app to send data" until the first crash/test event arrives.

## 4. Build and send a test crash
Crash collection is **disabled in debug builds** by design. Use a release build:

```bash
cd android
./gradlew assembleRelease          # APK: android/app/build/outputs/apk/release/app-release.apk
adb install -r app/build/outputs/apk/release/app-release.apk
```
1. Open the app once, use it for a minute, then close it normally.
2. To force a test crash, temporarily add `import { getCrashlytics, crash } from '@react-native-firebase/crashlytics'; crash(getCrashlytics());` behind a button, build release, tap it, **reopen the app** (reports upload on the next launch). Remove the button afterwards.
3. Within a few minutes the crash appears under **Crashlytics → Dashboard**. First-time setup can take up to ~30 minutes to show the "enabled" confirmation.

## 5. What gets reported (and what does not)
- JS errors (fatal and unhandled promise rejections) and native crashes (Java/Kotlin and NDK).
- Non-fatal errors on the alarm path (scheduling failed, sound fallback used, foreground service refused to start).
- Breadcrumbs (visible on each crash report under **Logs**): `alarm_scheduled`, `alarm_schedule_failed`, `alarm_fired`, `alarm_rang`,
  `challenge_started`, `challenge_completed`, `challenge_failed`, `challenge_game_load_failed`, `emergency_snooze`, `permission_denied: <name>`.
- User id: a random UUID generated on the device (`CrashLog.init`). It is not linked to a name, e-mail, Google account or advertising id.
- **Never** reported: names, photos, quotes, sound/file names, alarm labels.

## 6. Release builds & readable stack traces
The Crashlytics Gradle plugin uploads the R8 mapping file and native symbols automatically during `bundleRelease` / `assembleRelease`
**when `google-services.json` exists and you are online**. Keep `android/app/build/outputs/mapping/release/mapping.txt` of every Play upload as a backup.

## 7. If something goes wrong
- **Build error "No matching client found for package name"** → the package name in `google-services.json` is not `com.dayekup`; re-download after registering the right app.
- **Nothing shows up** → make sure you tested with a *release* build, reopened the app after the crash, and that the device is online.
- **To switch Crashlytics off for users** (e.g. a consent screen later) call `setCrashlyticsCollectionEnabled(getCrashlytics(), false)`; it persists between launches.
