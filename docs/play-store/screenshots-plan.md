# Screenshot & graphics plan

Play requires at least 2 phone screenshots; use **8** (maximum). Capture from a real release build on a phone with a clean status bar
(full battery, no notifications; Settings → Developer options → Demo mode). Dark/light consistent across all shots.

## Phone screenshots — 1080 × 1920 px (9:16), PNG or JPEG, ≤ 8 MB each

Play accepts 16:9 up to 9:16 with each side 320–3840 px; 1080×1920 is the safe standard.

| # | Screen to show | Headline (overlay text, ≤ 6 words) | Notes |
|---|---|---|---|
| 1 | Ringing screen: big time, photo background, quote, "swipe to wake" slider | **Wake up for real** | Hero shot; use a nice morning photo |
| 2 | A mini-game in play (Knife Thrower or Stack Tower, timer badge visible) | **Beat the game to stop it** | Show the 30 s timer badge |
| 3 | Challenge picker in Create Alarm (list of challenges) | **Pick your wake-up challenge** | Show 4+ challenge cards |
| 4 | Speed Math challenge with answer grid | **Quick brain boost** | |
| 5 | Home screen: next alarm card + streak | **Build a wake-up streak** | |
| 6 | Wake heatmap / profile stats | **See your mornings at a glance** | Use realistic (not fake-claimed) sample data |
| 7 | Create Alarm: time, repeat days, sound, photo | **Your time, sound and photo** | |
| 8 | Permissions screen (all green) | **Rings on time, every time** | Do not promise "never fails"; headline is about the setup |

How to produce: capture raw screenshots with `adb exec-out screencap -p > shot1.png` (resolution depends on the phone; or use an emulator
with a 1080×1920 profile), then add headlines in Canva/Figma with the brand orange. Keep ~10 % safe margin around text.

## Feature graphic — 1024 × 500 px, PNG or JPEG (no alpha), ≤ 15 MB
- Required for the store listing. Left: app icon + "Dayekup" + tagline "The alarm you have to beat." Right: a phone mockup with the ringing screen or a game.
- Keep key content inside the central ~924×400 area (edges can be cropped). No screenshots of competitors, no "#1/award" badges, no Play-store badges.

## App icon — 512 × 512 px, 32-bit PNG, ≤ 1 MB
- Exactly 512×512, full-bleed square (Play applies the rounded mask; do **not** pre-round corners or add a drop shadow).
- sRGB, with alpha allowed but the final store icon is shown on a white/grey background, so use an opaque background.
- Source: the launcher icon (`android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png` is the foreground only). Export a 512×512 version from the original design file.
- The in-app adaptive icon already exists (`mipmap-anydpi-v26`).

## Optional (skip for the first release)
- 7-inch / 10-inch tablet screenshots (only needed if you target tablets).
- Promo video (YouTube link) — do not use Play's "autoplay" without checking policy.

## Checklist before upload
- [ ] 8 phone screenshots, 1080×1920, headlines proofread
- [ ] Feature graphic 1024×500
- [ ] Icon 512×512
- [ ] No personal photos of real people without permission; no real names/emails visible
- [ ] Screenshots match the actual app (Play rejects misleading screenshots)
