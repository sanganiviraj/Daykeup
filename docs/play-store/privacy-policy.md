# Dayekup Privacy Policy

> **DRAFT — needs your review before publishing.** Fill the `[PLACEHOLDERS]`, have it reviewed (ideally by a lawyer if you operate in
> the EU/UK/California or plan to add ads/subscriptions later), host it at a public URL **that does not require login**
> (e.g. GitHub Pages, your website) and paste that URL in Play Console → App content → Privacy policy **and** inside the app
> (Play requires it to be reachable from the store listing; an in-app link is recommended). This text describes release 1.0.0 only
> and must be updated whenever the app's data handling changes (e.g. ads, accounts, analytics).

**Effective date:** [DATE]
**App:** Dayekup (Android, package `com.dayekup`)
**Developer / data controller:** [YOUR NAME OR COMPANY], [ADDRESS OR COUNTRY]
**Contact:** [SUPPORT EMAIL]

## 1. Summary
Dayekup is an alarm clock. Your alarms, photos, sounds and wake-up statistics are stored **only on your phone**. We do not have user
accounts, we do not show ads, and we do not sell or share your personal data. The app sends **anonymous crash reports** to Google
Firebase Crashlytics so we can fix bugs.

## 2. Data stored on your device only
This data never leaves your phone and we cannot see it:
- **Alarms:** time, repeat days, label, chosen challenge and difficulty, vibration setting, chosen sound.
- **Motivational photo and quote:** a photo you choose from your gallery is copied into the app's private storage and shown on the ringing screen. The quote you type is stored with the alarm.
- **Your name (optional):** if you enter a name during setup, it is stored locally.
- **Wake-up statistics:** streak, points, level and the dates on which you completed a wake-up challenge (used for the streak and heatmap).
- **Settings:** onboarding and permission-setup progress.
- **Custom alarm sound:** if you pick a song, the app stores only the link (URI) to that file; the audio file itself is not copied or uploaded.

You can delete all of this at any time by deleting an alarm (this also removes its photo), clearing the app's storage in Android Settings, or uninstalling the app.

## 3. Data collected by Firebase Crashlytics
We use **Google Firebase Crashlytics** to receive crash and error reports. When the app crashes or reports a non-fatal error, Crashlytics collects:
- Crash logs and stack traces, and short app events leading up to the problem (for example "alarm scheduled", "challenge started", "permission denied: notifications"). These events contain **no names, photos, quotes, sound names or alarm labels**.
- Device and app information: device model, Android version, free memory/disk, app version, orientation, whether the app was in the foreground.
- A random **installation identifier** and a random anonymous **user id** generated on your device. They are not linked to your name, e-mail, phone number, Google account or advertising ID.

Purpose: diagnosing and fixing crashes. Crash data is processed by Google as our service provider; see
[Firebase privacy information](https://firebase.google.com/support/privacy) and [Google Privacy Policy](https://policies.google.com/privacy).
Crash reports are sent over an encrypted connection (HTTPS). Crash data is retained by Crashlytics for about 90 days.

## 4. Permissions and why the app uses them
| Permission | Use |
|---|---|
| Exact alarms | Ring at the exact time you set |
| Notifications / full-screen alerts / display over other apps | Show the ringing screen when an alarm goes off, including on the lock screen |
| Foreground service (media playback) and wake lock | Keep the alarm sound playing when the screen is off or the app is closed |
| Run at startup | Re-schedule your alarms after the phone restarts |
| Vibrate | Optional vibration while ringing |
| Internet | Only to upload crash reports |
| Photo access | The system photo picker gives the app only the single photo you choose; the app does not browse your gallery |

The app does **not** use your location, contacts, microphone, camera, SMS, call log or advertising ID.

## 5. Sharing
We do not sell personal data and do not share it with third parties for advertising. The only recipient is Google (Firebase Crashlytics) acting as our processor for crash reports. We may disclose information if the law requires it.

## 6. Children
Dayekup is not directed to children under 13 (or under 16 in the EU) and we do not knowingly collect personal data from children. [CHECK: if you choose a "13+" or "all ages" rating, state it consistently with the Play Console target audience answers.]

## 7. Your rights and choices
- Because alarms, photos and statistics are stored only on your device, you control them: edit/delete in the app, clear app data, or uninstall.
- For crash reports: you may ask us to delete crash data associated with your device by emailing [SUPPORT EMAIL]; we will need the app version and device model/time of the crash to locate it. Depending on where you live (for example the EU/UK GDPR or California CCPA) you may have rights of access, deletion and objection; contact us to exercise them.
- You can stop crash reporting by uninstalling the app. [OPTIONAL: add an in-app switch before launch if you want crash reporting to be opt-in.]

## 8. Security
Data on the device is kept in the app's private storage, protected by Android's app sandbox. Crash reports are transmitted using HTTPS. No system is perfectly secure.

## 9. Changes
We will update this page and the effective date when the app's data practices change (for example if ads or accounts are added) and, where required, tell you in the app.

## 10. Contact
[SUPPORT EMAIL]  ·  [POSTAL ADDRESS OR COUNTRY]
