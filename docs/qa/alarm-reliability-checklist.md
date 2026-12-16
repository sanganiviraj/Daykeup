# Dayekup — alarm reliability test matrix (real phones)

Run on a **release** build (`assembleRelease` APK or Play internal-testing install), not a debug build.
Record: device model, Android version, app versionName/versionCode, date.

**How to use:** for each row, set the alarm for the stated time (usually 2–3 minutes ahead unless the row says otherwise),
perform the setup, and wait. A row passes only if **all** of: (1) the alarm rings within ~5 s of the set time,
(2) the sound is audible on the alarm volume, (3) the challenge screen is reachable (lock screen or notification),
(4) the sound stops only after finishing the challenge (or the emergency path), (5) the next repeat is armed (repeating rows).

Result codes: ✅ pass · ❌ fail (write what happened) · — not run.

## A. Core scenarios (run on every device)

| # | Scenario | Setup | Expected | Pass | Fail | Notes |
|---|---|---|---|---|---|---|
| A1 | Baseline, app open | App in foreground on Home | Rings, ringing screen opens | | | |
| A2 | App in background | Press Home | Rings, screen opens | | | |
| A3 | App swiped away | Swipe app out of Recents | Rings, notification + screen | | | |
| A4 | Phone locked, screen off (short) | Lock, wait for alarm | Screen wakes, challenge over lock screen | | | |
| A5 | Phone locked, screen off **8+ hours** | Set alarm for the morning, leave charging/unplugged overnight | Rings on time, screen wakes | | | |
| A6 | Reboot | Set alarm, reboot, **do not unlock** | Rings (device-protected storage) | | | |
| A7 | Reboot then unlock | Set alarm, reboot, unlock, wait | Rings | | | |
| A8 | Battery saver ON | Settings → Battery saver on | Rings | | | |
| A9 | Battery "Restricted" for Dayekup | App info → Battery → Restricted | Rings (or onboarding screen warns) | | | |
| A10 | Do Not Disturb (total silence / alarms only) | Enable DND | Rings (alarms allowed) | | | |
| A11 | Silent / vibrate mode | Ringer silent | Rings on alarm volume | | | |
| A12 | Alarm volume at 0 | Set alarm volume to 0 | Rings audibly (app raises to ~85%) | | | |
| A13 | Media playing | Play music/YouTube, wait | Alarm takes over, music does not drown it | | | |
| A14 | Bluetooth earbuds / speaker connected | Connect BT, phone away | Rings from the **phone speaker** (and BT) | | | |
| A15 | Wired headphones plugged in | Plug in | Rings from the phone speaker | | | |
| A16 | Phone call in progress / just ended | Make a call at alarm time | Alarm still rings after call | | | |

## B. Time & clock changes

| # | Scenario | Setup | Expected | Pass | Fail | Notes |
|---|---|---|---|---|---|---|
| B1 | Timezone change | Set 07:00 alarm, change timezone (e.g. Settings → Date → another zone) | Next ring at **07:00 local** in the new zone | | | |
| B2 | Automatic time off + manual clock moved forward | Move clock to 1 min before the alarm | Rings at the new clock time | | | |
| B3 | Manual clock moved back | Move clock back 1 h | Rings at its wall-clock time (no double ring) | | | |
| B4 | Date change | Change date forward one day (repeating alarm) | Next ring is correct weekday | | | |
| B5 | DST change night (or simulate by changing region to one with DST) | Repeating alarm over the clock change | Still rings at the same wall-clock time | | | |
| B6 | 12 AM / 12 PM | Set 12:00 AM and 12:00 PM alarms | Ring at midnight / noon (not swapped) | | | |

## C. Repeating alarms

| # | Scenario | Expected | Pass | Fail | Notes |
|---|---|---|---|---|---|
| C1 | Mon–Fri alarm, finish challenge Monday without opening the app Tuesday | Rings Tuesday | | | |
| C2 | Weekend skip (Fri → Mon) | Does not ring Sat/Sun, rings Mon | | | |
| C3 | Single repeat day, week later | Rings on the same weekday next week | | | |
| C4 | Phone off at alarm time, turned on later | Does not ring late for a one-time alarm; repeating alarm armed for next day | | | |

## D. Ringing screen & challenge integrity

| # | Scenario | Expected | Pass | Fail | Notes |
|---|---|---|---|---|---|
| D1 | Press Back on ringing screen | Nothing happens, alarm keeps ringing | | | |
| D2 | Swipe-back gesture on ringing screen | Nothing happens | | | |
| D3 | Press Home during ringing | Sound continues, notification visible | | | |
| D4 | Swipe the notification away (Android 14+) | Sound continues; reopening app returns to ringing screen | | | |
| D5 | Force-close app from Recents mid-challenge | Sound resumes/keeps ringing; opening app returns to ringing screen | | | |
| D6 | Kill the app process (`adb shell am kill com.dayekup`) while ringing | Alarm keeps ringing / restarts ringing | | | |
| D7 | Let the 30 s timer run out | "Time's up", alarm rings again | | | |
| D8 | Complete challenge | Sound + vibration + notification stop, success screen | | | |
| D9 | Two alarms 1 minute apart, ignore the first | Second takes over, one challenge stops it, no crash | | | |
| D10 | Second alarm fires while playing the challenge of the first | Sound resumes, ringing screen for the new alarm | | | |
| D11 | Turn the game to fail to load (Airplane mode is irrelevant; use `adb shell pm clear com.google.android.webview` or a device with WebView disabled) | Falls back to Speed Math challenge | | | |
| D12 | Emergency snooze | Asks to confirm, stops alarm, applies penalty | | | |
| D13 | Custom song deleted / permission revoked | Falls back to default alarm sound (never silent) | | | |
| D14 | Custom sound is corrupt/unsupported file | Falls back to default alarm sound | | | |
| D15 | Notification permission denied (Android 13+) | App warns; alarm still rings | | | |
| D16 | Full-screen intent denied (Android 14+) | Heads-up notification + sound; tapping opens challenge | | | |
| D17 | Exact-alarm access revoked (Android 12/12L only) | App shows a warning banner; re-check on resume | | | |

## E. OEM background killers (run on every OEM you can borrow)

For each: complete the in-app permission screen, then run **A3 (swiped away)**, **A5 (overnight)** and **A6 (reboot)**.

| Device (model / OS) | A3 | A5 | A6 | Autostart / battery steps done | Notes |
|---|---|---|---|---|---|
| Xiaomi / Redmi / POCO (HyperOS / MIUI) | | | | Autostart ✔ Lock-screen ✔ Pop-ups ✔ Battery "No restrictions" ✔ | |
| Oppo / Realme (ColorOS) | | | | Auto-launch ✔ Background freeze off ✔ | |
| Vivo / iQOO (Funtouch / OriginOS) | | | | Autostart ✔ High background power ✔ | |
| Samsung (One UI) | | | | Not in "Sleeping apps" ✔ "Never sleeping" ✔ Battery Unrestricted ✔ | |
| OnePlus (OxygenOS) | | | | Battery optimisation off ✔ Auto-launch ✔ | |
| Google Pixel (control) | | | | n/a | |
| Android 12 / 12L device | | | | Exact-alarm toggle on ✔ | |
| Android 14+ device | | | | Full-screen intent on ✔ | |

## F. Sign-off

- Devices tested: ______________________  Date: __________  Tester: __________
- Blocking failures (must be fixed before release): ______________________________
- Release approved: ☐ yes ☐ no
