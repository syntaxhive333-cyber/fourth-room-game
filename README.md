# The Fourth Room — Mystery Cases

Android-first mystery / escape-room game by Syntax Hive. React Native + Expo (JavaScript), fully offline, progress saved on device.

## The game
You are a detective. Every case has **four locked, interlinked rooms**. Solve mini-games to open each room; every room gives a tool for another room, a story clue, and part of the final answer. End each case with a deduction: **who, how, why**.

**Case 1 — The Missing Curator** (complete and playable):
1. **The Study** — hidden-object search (5 objects) + coloured-book pattern → brass key, torn photograph, stopped clock (11:47).
2. **The Library** — brass key + 4-digit code-guessing safe (code from the clock) → UV torch, lab keycard, altered visitor log.
3. **The Laboratory** — chemical-order puzzle from the torn photo → fingerprint proving Maya Chen innocent.
4. **The Vault** — UV wall pattern (book pattern reversed) + clock code + fingerprint scanner → Dr Vane found alive.
5. **Final deduction** — culprit / method / motive, 1–3 stars, then the Case 2 "Haunted Hotel" cliffhanger teaser.

Engagement systems: coins, hint tokens (3-level hints, buyable with coins), XP + detective rank (Rookie → Inspector → Master Detective), daily missions (3, reset by date), case missions, weekly mission, claimable rewards, 7-day login streak, room-complete reward chests, achievement badges, evidence collection, next-objective bar with case %, reward popups with vibration, replay for 3 stars. No energy system, no gambling.

## Run locally
```bash
npm install
npm test          # game-logic unit tests (Node)
npx expo start    # then open in Expo Go / emulator
```

## Build the Android APK (next step — not done in this delivery)
Uses the existing Syntax Hive Expo account (same flow as ConvertHive):
```bash
npx eas-cli@latest login
npx eas-cli@latest init        # creates the EAS project; put its projectId in app.json extra.eas.projectId
npx eas-cli@latest build --profile preview --platform android   # installable APK (eas.json)
```
OTA updates: `expo-updates` is installed but **disabled** in `app.json` until a real EAS project exists. After `eas init`, set `updates.enabled: true` and `updates.url` to `https://u.expo.dev/<projectId>`, then publish with `eas update --channel preview`.

## Structure
- `App.js` — all screens + state-based navigation (Splash, Home/case map, Intro, Hallway, Rooms, Hidden objects, Pattern, Code, Chemical, Vault, Journal, Missions, Rewards/Streak, Profile, Deduction, Solved, Teaser), HUD, inventory bar, reward/chest/cliffhanger/hint modals.
- `lib/gameLogic.js` — pure, unit-tested logic: story data (suspects, clues, hints), puzzle checks, room gating, progression/objectives, stars, ranks, badges, streak + mission date logic.
- `tests/gameLogic.test.js` — Node unit tests.
- `assets/` — photographic room scenes (see `CREDITS.md`), generated icon/splash.
- Save data: AsyncStorage key `fourth-room-save-v1`.

## Adding Case 2
1. Add the case's story data (rooms, clues, suspects, puzzle answers, hints) to `lib/gameLogic.js` as a new case object.
2. Add photographic room assets to `assets/` and record sources in `CREDITS.md`.
3. Generalise the flags in `initialFlags()` per case (e.g. `flags.case2`) and reuse the puzzle screens with the new data.
4. Unlock the Case 2 card on Home once Case 1 is solved; move the cliffhanger teaser to Case 3.
