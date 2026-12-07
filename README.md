# Tariq – The Road to Jannah

This is an Expo (SDK 58) and expo-router app. It was converted from the Google Stitch exports in `../stitch_tariq_islamic_journey_widgets`.

```bash
npm install
npx expo start 
npx expo run:android       # then press i (iOS), a (Android) or w (web)
```

## Screens

Bottom tabs: **Tariq · Prayer · Ummah · Messages · Me**. Tasbih, Jannah, Quran, Azkar and the rest open from Home's quick actions.

| Route | Stitch source | Tier |
|---|---|---|
| `/` (Tariq tab) | New dashboard: next-prayer countdown, Hijri date, quick actions, ayah of the day, calendar strip, upcoming events, progress, nearby friends, latest post. The_soul_s_journey content sits below. | Free |
| `/ummah` (Ummah tab) | New: daily posts (1 a day), nearby friends & masjids | Free (3 nearest people) + Tariq+ (full nearby) |
| `/messages` (Messages tab) + `/chat/[id]` | New: conversations and 1:1 chat | Free |
| `/quran`, `/quran/[surah]` | New: Surah / Juz / Favorites index of all 114 surahs; reader with the full bundled text, recitation audio, bookmarks & last read. | Free (Khatam reading plan is Tariq+) |
| `/azkar`, `/azkar/[id]` | New: 8 azkar categories with daily progress, tap-to-count and favorites | Free |
| `/akhirah` | New: Dunya & Akhirah reflections (ayah + meaning + reminder + prompt, audio), "Two lives" animation. Daily reflection card on Home | Free |
| `/journey` (from Akhirah) | New: Journey of the Soul, an animated timeline of 11 stages (death, grave, Barzakh, resurrection, standing, shade, book, scales, pool, bridge, Jannah) with sources and "what makes it easier", plus a daily "Provisions for that Day" tracker | Stages 1–4 + 2 provisions free; the rest Tariq+ |
| `/tahajjud` (from Prayer tab) | New: Tahajjud Station with a last-third countdown, up to 5 daily alarms with Quran wake-up ayat, a night streak, motivation and the Ummah awake (sample data) | Tariq+ (locked preview) |
| `/member/[id]` (`/member/me` = preview) | New: member profile with shared streaks/stats, interests, buddy streak (send daily light, milestones 3/7/14/30/100 with Noor + celebration) | Free (3 buddy streaks; unlimited Tariq+) |
| `/sakinah` | New: Sleep / Calm / Anxiety / Motivation / Naat listening, sleep timer, breathe-with-dhikr | 2 free tracks per mood; rest Tariq+ |
| `/calendar` | New: Hijri month grid, sunnah fasts, upcoming Islamic events | Free |
| `/prayer` | prayer_sacred_horizons, condensed. The five prayers lead by day; Tahajjud leads from Isha to Fajr (`src/lib/prayerClock.ts`) | Free |
| `/qibla` (opened from Home) | Qibla bearing for a sample location | Free |
| `/tasbih` (opened from Home quick actions) | tasbih_remembrance_counter | Free |
| `/jannah` (opened from Home quick actions) | Rebuilt: 8 animated gates, target a gate, daily deeds with hadith sources, streaks. Free users see a dimmed/blurred preview with a lock | Tariq+ |
| `/profile` (Me tab) | profile_spiritual_ledger (Qada, Wasiyyah and analytics locked) | Free + Tariq+ |
| `/deeds` | deeds_of_light_jannah_keys | Tariq+ |
| `/garden` | rawdah_quest_the_garden_of_istighfar_light | Tariq+ |
| `/suhbah` | suhbah_spiritual_companions | Tariq+ |
| `/companion/[id]` | companion_profile_spiritual_ledger | Tariq+ |
| `/paywall` (modal) | (new) | – |

These were not converted: the iOS widget, StandBy and Dynamic Island galleries need native WidgetKit work. The Arabic RTL and Tahajjud-alerts variants of Home were also left out.

## Free / paid gating

- `src/premium/features.ts` is the single map that marks each feature as `free` or `premium`. It also holds `TRIAL_DAYS`.
- `src/premium/entitlement.ts` is a Zustand store that holds the `free | trial | premium` status and exposes `hasAccess(feature)`. It is a **local stub with no real payments**. To add billing (RevenueCat, StoreKit…), replace `startTrial`, `purchase` and `restore` here, and the screens don't change.
- `src/premium/PremiumGate.tsx` provides three pieces:
  - `<PremiumGate feature>` wraps a whole paid screen.
  - `<LockedSection feature>` locks one section inside a free screen.
  - `<PremiumBadge>` marks the entry points that lead to paid screens.
- In dev builds, the paywall has a "reset to free tier" button. The Me tab also has a temporary Tariq+ switch for testing.

## Layout

```
src/app/          routes (expo-router)
src/components/   shared UI (Card, Pill, GoldButton, Ring, PrayerRow…)
src/theme/        design tokens from the Stitch DESIGN.md
src/data/         mock data + in-memory prayer log
src/premium/      tier map, entitlement state, gate components
```

The Hijri dates use a tabular calendar in `src/lib/hijri.ts`, which can be about ±1 day off from moon sighting. Everything else (prayer times, people, posts, messages) is mock data in `src/data/`. Prayer times, Qibla and persistence are marked as next steps.

## Quran text & recitation

- **Text is bundled in the app** (`src/data/quran-text.json`, ~2 MB, 6,236 ayahs) and read through `src/lib/quranText.ts`. No network is needed to read.
  - Arabic: Tanzil Project Uthmani text (https://tanzil.net), exported via alquran.cloud. Tanzil's terms allow free use, including commercial, **as long as the text is not modified and tanzil.net is credited**. The only processing done was moving the leading Bismillah out of ayah 1 (except surahs 1 and 9) so it renders as a header. The credit is shown at the bottom of every surah.
  - English: M. Pickthall (1930), public domain.
  - Font: Amiri Quran (OFL), needed for the Uthmani small high marks.
- **Recitation streams** from `EXPO_PUBLIC_QURAN_AUDIO_BASE_URL`, which defaults to the public islamic.network CDN, using the layout `<base>/<bitrate>/<reciter>/<globalAyah>.mp3`. To use your own server, set that env var and host files with the same layout. Reciters are listed in `src/config.ts`.
- **Offline:** "Download surah" saves each ayah's mp3 under the app's documents folder (`src/lib/recitation.ts`), and playback uses the local file when it's there. This only works in the mobile app; web always streams.

## Gates of Jannah

The gates and deeds live in `src/data/gates.ts`, and tracking lives in `src/data/JannahContext.tsx`. Each gate is marked with how well its name is attested:
- **Named in Sahih hadith:** as-Salah, al-Jihad, ar-Rayyan and as-Sadaqah (Bukhari 1897, Muslim 1027).
- **Described in hadith:** al-Ayman (Bukhari 4712) and the parent as "the middle gate" (Tirmidhi 1900).
- **Named by scholars:** al-Kazimin al-Ghayz and al-Hajj.

The hadith references were compiled for guidance and **should be checked by a qualified scholar before release**.

## Sakinah audio

Quran tracks (`src/data/sakinah.ts`) stream ayah by ayah from the same recitation server as the reader. **Naats and nasheeds are placeholders.** Add a `url` to each one with licensed, voice-only audio (or your own recordings) before release. Until then they show a "Soon" badge. No instrumental music is used.

## Journey of the Soul

`src/data/journey.ts` holds each stage's Quran/hadith summaries and the deeds that make it easier. The references were compiled from well-known collections, and **need scholar review before release**. The daily provisions are stored with the Jannah deed log (`src/data/JannahContext.tsx`, namespace `day`).

## Tahajjud Station

- The last third of the night is computed from Maghrib → Fajr (`src/data/tahajjud.ts`, currently mock times).
- Alarms are scheduled as daily local notifications with `expo-notifications` (`src/data/TahajjudContext.tsx`). On web they are only saved.
- **Notifications play the system sound.** To ring with a Quran ayah instead, bundle short audio files (under 30s on iOS) through the `expo-notifications` plugin `sounds` option and use a development build.
- **Community numbers and sound popularity are SAMPLE data** until a backend exists.

## Streaks & community

- Your streaks are in `src/data/useMyStreaks.ts`, shown as the streak bar on Home and Me. Tahajjud and buddy streaks are real. **Prayer, tasbih, Quran and azkar use sample baselines** until per-day history is stored.
- Buddy streaks, sharing settings and the members are in `src/data/social.tsx`. **Other members' stats and their daily light are simulated** until a backend exists.
- Privacy: the "What I share" switches in Me decide which stats appear on your public profile.

## Tasbih beads

`src/components/TasbihStrand.tsx` draws the moving beads, and `src/data/tasbih.ts` lists the bead types. The bead images and click sounds in `assets/tasbih/` are original and generated by `python3 scripts/make-tasbih-assets.py` (needs numpy and Pillow). To add or change a bead, edit that script and run it again.

## Live

The indicator at the top of Home opens `/live`. The numbers and moments in `src/data/live.ts` are **sample data** and are labelled that way in the app. When a server provides real counts, replace them there and set `LIVE_IS_SAMPLE` to `false`, which turns "Live demo" into "Live". The person's own star is real: it lights after a prayer, azkar or tasbih that day.
