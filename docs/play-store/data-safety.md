# Play Console → App content → Data safety (answers for release 1.0.0)

Answers below are derived from the actual code (`app/`, `android/`). Re-check after adding any SDK (ads, analytics, accounts, subscriptions).
Verify against the merged manifest and `sdkDependencies.txt` before submitting.

## Section 1 — Data collection and security

| Question | Answer | Why |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes** | Crashlytics collects crash logs, diagnostics and an installation id |
| Is all of the user data collected by your app encrypted in transit? | **Yes** | Firebase uses HTTPS; no other network traffic exists |
| Do you provide a way for users to request that their data be deleted? | **Yes** | Via e-mail (put the address in the privacy policy). Alarms/photos/stats are local and removed by clearing storage or uninstalling |
| Does your app follow Play Families Policy? | **No** (not a children's app) | Target audience is 13+/18+ |

## Section 2 — Data types

Only these are **collected** (sent off the device). Everything else stays on the device and is **not "collected"** under Google's definition
(data that never leaves the device is not declared).

### App info and performance
| Data type | Collected? | Shared? | Optional? | Purpose |
|---|---|---|---|---|
| **Crash logs** | **Yes** | **No** | **No** (always on; make it optional if you add a toggle) | Analytics / App functionality (diagnostics) |
| **Diagnostics** | **Yes** | **No** | **No** | Analytics (diagnostics) |
| Other app performance data | No | | | |

### Device or other IDs
| Data type | Collected? | Shared? | Optional? | Purpose |
|---|---|---|---|---|
| **Device or other IDs** (Firebase installation ID + random anonymous user id) | **Yes** | **No** | **No** | Analytics (diagnostics) |

### Everything else → **Not collected**
- Location, Personal info (name, e-mail, address, phone…), Financial info, Health and fitness,
  Messages, **Photos and videos** (the chosen photo is copied inside the app's private storage and never uploaded), Audio files
  (custom song URI stays on device), Files and docs, Calendar, Contacts, App activity, Web browsing, Advertising ID.

> The optional name typed in onboarding is stored locally only → not collected. If you ever upload it (cloud backup, leaderboards) change this.

## "Shared" explanation
Google (Firebase Crashlytics) acts as a **service provider / processor** for crash reports, which Google's Data safety guidance
excludes from "sharing". Therefore answer **Shared = No** for the three types above.

## Data handling details to enter
- Data is encrypted in transit: Yes.
- Data is processed ephemerally: No.
- Collection is required (user cannot turn it off): Yes for the three types (until you add an opt-out).

## Ads / monetisation questions elsewhere in App content
- Ads: **No** (this release has none).
- Government app: No. Financial features: None. Health apps: **No** (it is an alarm clock; do not claim sleep/health features).
- News app: No. COVID-19: No.
- Advertising ID declaration: the manifest must **not** contain `com.google.android.gms.permission.AD_ID` unless you use it. Firebase Crashlytics does not require it; verify the merged manifest.

## Pre-submission verification commands
```bash
# permissions that will be in the AAB
cd android && ./gradlew bundleRelease
unzip -p app/build/outputs/bundle/release/app-release.aab base/manifest/AndroidManifest.xml | strings | grep -i permission
# or, for the merged manifest as XML:
cat app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml | grep "uses-permission"
```
