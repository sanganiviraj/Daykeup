# Dayekup — Android permissions & Play Console declarations

Source of truth: `android/app/src/main/AndroidManifest.xml`. Merged-manifest additions from libraries
are listed at the bottom.

## 1. Permissions the app declares, with justification

| Permission | Why the alarm needs it (one line) |
|---|---|
| `USE_EXACT_ALARM` | Core function is an alarm clock: alarms must ring at the exact minute the user chose (auto-granted on Android 13+ for alarm-clock apps). |
| `SCHEDULE_EXACT_ALARM` (`maxSdkVersion=32`) | Same exact-time requirement on Android 12/12L, where `USE_EXACT_ALARM` does not exist. |
| `RECEIVE_BOOT_COMPLETED` | Re-arms saved alarms after the phone restarts or the app is updated, otherwise alarms would be lost. |
| `WAKE_LOCK` | Keeps the CPU awake for the few seconds/minutes the alarm is starting and ringing so the sound is never cut off. |
| `VIBRATE` | Optional per-alarm vibration while the alarm rings. |
| `POST_NOTIFICATIONS` | Shows the "alarm is ringing" notification (required for the foreground service and the lock-screen fallback) on Android 13+. |
| `USE_FULL_SCREEN_INTENT` | Opens the wake-up challenge over the lock screen when the alarm fires (Android 14+ makes this a special permission). |
| `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MEDIA_PLAYBACK` | A foreground service of type `mediaPlayback` plays the alarm sound so it keeps ringing when the app is in the background or killed. |
| `SYSTEM_ALERT_WINDOW` | "Display over other apps" lets the ringing screen open from the background on Android 10+, where background activity starts are blocked. **Play review risk — see note.** |
| `INTERNET` | Used only by Firebase Crashlytics to upload crash reports. The app has no other network code. |

### Removed in this release (were declared but unused)
`READ_MEDIA_AUDIO`, `READ_EXTERNAL_STORAGE` (custom sounds use the system file picker, which needs no storage permission),
`DISABLE_KEYGUARD` (never called; the activity uses `showWhenLocked`/`turnScreenOn`),
`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (Google Play restricts it and `setAlarmClock()` alarms are already exempt from Doze;
the app now opens the battery-optimization *list* instead, which needs no permission),
and the double declaration of `SCHEDULE_EXACT_ALARM` + `USE_EXACT_ALARM` on all API levels.

### Notes / risks
- **`SYSTEM_ALERT_WINDOW`** is the permission most likely to draw a Play policy question. It is kept because the ringing
  screen is launched from a background service. If Google rejects it, remove it from the manifest and from the
  permission screen; the full-screen-intent notification still opens the challenge on a locked phone, but on an
  unlocked phone the user will only get a heads-up notification (the sound keeps ringing).
- `setAlarmClock()` is used for scheduling, which Android does not gate behind the exact-alarm permission; the
  declarations above exist because the app also checks `canScheduleExactAlarms()` and Play expects them for alarm apps.

## 2. Play Console declarations (copy-ready)

### 2a. Exact alarm permission (App content → Exact alarms / "Use of exact alarm permission")
**Permission:** `USE_EXACT_ALARM` (and `SCHEDULE_EXACT_ALARM` for Android 12–12L)
**Core functionality category:** Alarm clock
**Declaration text:**
> Dayekup is an alarm clock app. Its core and only primary function is to ring at the exact time the user sets in order to wake them up, and the user must complete an on-screen challenge to turn the alarm off. An alarm that fires minutes late would defeat the app's purpose, so inexact alarms are not acceptable. The app schedules alarms with `AlarmManager.setAlarmClock()`, shows the next alarm in the system UI, and does not use exact alarms for advertising, syncing, polling or any background work.

### 2b. Full-screen intent (App content → Full-screen intent / "Use of full screen intent permission")
**Permission:** `USE_FULL_SCREEN_INTENT`
**Core functionality category:** Alarms
**Declaration text:**
> Dayekup is an alarm clock. When an alarm goes off while the phone is locked or the screen is off, the app uses a full-screen intent on a `CATEGORY_ALARM` notification to show the wake-up challenge screen over the lock screen, exactly like a system clock app. The full-screen intent is used only when an alarm the user scheduled is ringing and never for promotions, messages or any other notification. If the permission is denied, the alarm still rings through a foreground service and a high-priority notification.

### 2c. Foreground service (App content → Foreground service permissions)
**Type:** `mediaPlayback` (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`)
**Declaration text:**
> When a user-scheduled alarm fires, a foreground service plays the alarm sound on the alarm audio stream and loops it until the user completes the wake-up challenge. It must be a foreground service because the app is usually in the background or not running when the alarm fires, and the sound must not be interrupted by the system. The service stops as soon as the alarm is dismissed.

**Video to attach (required by Play for foreground-service declarations):** screen-record: set an alarm 1 minute ahead → lock phone → alarm rings with notification → challenge opens → complete it → sound stops.

### 2d. Display over other apps (`SYSTEM_ALERT_WINDOW`)
> Used so the ringing screen of a user-scheduled alarm can open when the app is in the background, which Android 10+ otherwise blocks. The app draws nothing over other apps at any other time.

## 3. Permissions added by libraries at merge time (verified in the release build)
- `ACCESS_NETWORK_STATE` — added by Firebase (Crashlytics checks connectivity before uploading a report). Normal permission, no declaration needed.
- `com.dayekup.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` — added by AndroidX; app-internal signature permission.
- `WRITE_EXTERNAL_STORAGE` / `READ_EXTERNAL_STORAGE` — added by `react-native-fs`; **removed** in our manifest (`tools:node="remove"`) because the app only uses its private storage.

Re-check `android/app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml` after every dependency change.
The Data safety answers in `data-safety.md` assume nothing else is added.
