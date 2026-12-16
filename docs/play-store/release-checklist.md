# Play Store release checklist (first release of Dayekup)

Requirements were checked on 2026-12-16 against Google's help pages. **Re-verify the two items marked ⚠ the day you upload**, Google changes them:
- ⚠ Closed-testing rule: <https://support.google.com/googleplay/android-developer/answer/14151465>
- ⚠ Target API level: <https://support.google.com/googleplay/android-developer/answer/11926878> (new apps/updates must target **Android 16 / API 36** since 31 Aug 2026 — this project already has `targetSdkVersion = 36`).

## 0. Before you touch Play Console (code side)
- [ ] `android/keystore.properties` and `android/app/dayekup-release.keystore` exist. **Back both up outside the repo** (password manager + encrypted drive). Losing the key = you cannot update the app (unless you enrol in Play App Signing, step 3, which protects against loss of the *app signing* key but not the upload key without a Google reset).
- [ ] Bump `DAYEKUP_VERSION_CODE` / `DAYEKUP_VERSION_NAME` in `android/gradle.properties` (code must be higher than the previous upload).
- [ ] Add `android/app/google-services.json` (see `docs/firebase-setup.md`) so the uploaded build reports crashes.
- [ ] `npm test`, `npx tsc --noEmit`, `cd android && ./gradlew bundleRelease assembleRelease`
- [ ] Run `docs/qa/alarm-reliability-checklist.md` on at least 2 real phones (one Xiaomi/Oppo/Vivo/Samsung) with the release APK.
- [ ] Privacy policy hosted at a public URL (`privacy-policy.md`), contact email created.
- [ ] Upload artifact: `android/app/build/outputs/bundle/release/app-release.aab`.

## 1. Create the developer account (one-time fee: US$25)
1. Go to <https://play.google.com/console/signup> with the Google account that will own the app long-term (use a dedicated account, not a throw-away).
2. Choose **Personal** or **Organization**:
   - **Personal**: fastest, but subject to the **closed testing requirement** (step 5).
   - **Organization**: needs a D-U-N-S number and a business website; **not** subject to the 12-tester rule. Choose this if you have a registered business.
3. Pay the **$25** registration fee (card).
4. **Identity verification**: government ID + (personal) a verified phone number and address, and access to an Android device for the Play Console app verification. Allow a few days.
5. Enter developer name (public), contact email and phone (the email is shown on the store listing).

## 2. Create the app
Play Console → **Create app**:
- App name: `Dayekup: Game Alarm Clock`
- Default language: English (United States)
- **App** (not Game) · **Free**
- Accept Developer Program Policies and US export laws.

## 3. Set up the app (Dashboard → "Set up your app")
- [ ] **App access:** "All functionality is available without special access" (there are no logins).
- [ ] **Ads:** No ads.
- [ ] **Content rating:** start the IARC questionnaire (Category: *Utility, Productivity, Communication or Other*). Answer honestly: no violence (cartoon mini-games such as knife throwing/air hockey/shadow duel: answer the violence questions according to what is on screen; a knife-throwing game with no blood/humans usually reads as "fantasy/cartoon violence" — answer truthfully), no user-generated content shared with others, no location sharing, no purchases. Expect a rating around **Everyone / 3+ or 10+** depending on the violence answers.
- [ ] **Target audience and content:** choose **18+** (simplest) or 13+; **not** "under 13". Declare that the app is *not* designed for children, so Families Policy does not apply.
- [ ] **Data safety:** fill from `data-safety.md`.
- [ ] **Government apps:** No. **Financial features:** None. **Health:** No health features.
- [ ] **Privacy policy:** paste the public URL.
- [ ] **Advertising ID:** declare "No" (the app does not use it).
- [ ] **Exact alarm declaration**, **Full-screen intent declaration**, **Foreground service (mediaPlayback) declaration + video**: paste text from `permissions.md` §2.
- [ ] **Store settings:** category *Tools*, tags, contact details (email required).
- [ ] **Store listing:** copy from `listing.md`; upload 8 phone screenshots, feature graphic 1024×500, icon 512×512 (`screenshots-plan.md`).
- [ ] **App signing:** accept **Play App Signing** (default). You upload the AAB signed with the *upload key* (`dayekup-release.keystore`); Google re-signs with its own key.

## 4. Internal testing (fast, no review wait)
1. Testing → **Internal testing** → Create new release.
2. Upload `app-release.aab` (first upload enrols Play App Signing).
3. Release name (e.g. `1.0.0 (1)`), release notes → **Save → Review → Start rollout**.
4. Testers tab: create an email list (up to 100) → add yourself and friends → copy the **opt-in link** and install from Play on a real phone.
5. Confirm alarms ring from the Play-installed build (this is the real signed build — Play-signed builds can behave differently from your local APK for permission screens).
6. Fix issues → bump `DAYEKUP_VERSION_CODE` → upload again.

## 5. Closed testing (required before production for new personal accounts) ⚠
Per Google's help page (verified 2026-12-16): personal developer accounts **created after 13 Nov 2023** must run a **closed test with at least 12 testers who stay opted in continuously for 14 days**, then **apply for production access** in Play Console. Organization accounts are not covered. Open testing does not count.
1. Testing → **Closed testing** → create a track → upload the AAB (or promote the internal release).
2. Add testers (email list or Google Group), **at least 12**, preferably 15–20 as some drop out. They must accept the opt-in link and **stay opted in 14 days in a row**; the 14 days must be the *most recent* 14 days when you apply.
3. Ask testers to actually open the app and try alarms; use the feedback URL/email. Keep shipping fixes to the same closed track if needed (counts as long as the 12 stay enrolled).
4. After day 14: Dashboard → **Apply for production** → answer the questions (how testing went, what you changed, why the app is ready).
5. Google reviews the application (typically a few days); if approved, **Production** unlocks. If rejected, fix what they flag and re-run the test.

## 6. Production release
1. Production → **Create new release** → promote the tested AAB (same versionCode as tested, or a newer one).
2. Countries/regions: choose where to publish.
3. Release notes → **Save → Send for review**. First review can take from hours to **several days** (new apps with sensitive permissions — exact alarms, full-screen intent, overlay — are reviewed more carefully).
4. Staged rollout: start at 20–50 % and watch Crashlytics + Play Console **Android vitals** (ANRs/crashes) before 100 %.

## 7. After launch
- [ ] Monitor Play Console → Android vitals and Crashlytics daily for the first week.
- [ ] Reply to every review; many 1-star reviews will be "alarm didn't ring": ask for phone model + Android version and point to the in-app setup screen.
- [ ] Keep each release's `mapping.txt` (`android/app/build/outputs/mapping/release/`) and bump the version before each upload.

## Typical rejection reasons to pre-empt
| Risk | Mitigation |
|---|---|
| Exact alarm / full-screen intent declaration rejected | Use the exact text in `permissions.md`; the app is an alarm clock |
| `SYSTEM_ALERT_WINDOW` questioned | Explain it launches the ringing screen from the background; if rejected, remove it (see `permissions.md`) |
| Foreground service type declaration | Provide the screen-recording video described in `permissions.md` §2c |
| Misleading metadata | Do not claim sleep/health benefits, rankings or income |
| Missing privacy policy / broken URL | Host a public page; no login, no PDF download prompt |
