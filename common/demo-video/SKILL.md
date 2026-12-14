---
name: demo-video
description: Record a narrated demo video of a web app's happy scenarios, role by role, on a deployed environment - real sign-ins, real clicks, title cards, captions, highlights, real API exchanges shown on a Postman-style page - and build one MP4 that is safe to show management. Starts from a storyboard the user approves, records each part as its own clip with Playwright, re-records instead of editing frames, and checks the result for blanks, flashes and anything that looks like a bug. Use it when asked to "make a demo video", "record the happy scenarios", "redo the sprint N video", "re-record the <role> part", or to prepare a walkthrough for a demo meeting.
---

# Demo Video

Records the app the way a viewer would see it used: one clip per role, joined into one MP4. Playwright records the headless browser tab itself (`recordVideo`, `.webm`), so nothing on the user's screen is captured. ffmpeg joins the clips into H.264 MP4.

Read `references/lessons.md` before the storyboard. Every rule there cost a review round once.

## Look

The theme comes from the **`lean-brand`** skill (`.claude/skills/lean-brand/`): its `brand.json` (colours, Cairo font) and its logos. This skill defines no theme of its own; change Lean's look in `lean-brand` and the next recording follows. Read `lean-brand/SKILL.md` for the colours, layouts and rules.

How this skill applies it:

- **Title cards**: `cover`, `section` and `closing`, the three layouts `lean-brand` describes. Cover for the opening, section between roles, closing at the end.
- **Overlay**: captions are a plain navy glass card (rounded, soft shadow, a short fade-in); the click cursor is a magenta dot with a white ring and a halo.
- **Highlights stay amber** (`#f59e0b` frame and label, also on the Postman page): a functional colour, not Lean's, kept because it stands out on any screen (the user's choice, 13 Dec 2026).
- The app's own screens are recorded as they are: Lean appears only on the cards and in the overlay.
- Without `lean-brand` installed, the run falls back to neutral colours and warns. For a non-Lean client, override keys in the config's `brand` block (`primary`, `navy`, `grey`, `magenta`, `logoOnDark`, `logoOnLight`, `fontUrl`, `fontStack`) or point `DEMO_BRAND_DIR` at another brand folder of the same shape.

## Files

| Where | What | In git |
| --- | --- | --- |
| `docs/demos/demo.config.json` | App URL, login URL pattern, language, brand line, confirm buttons, API settings (shape: `references/config-example.json`) | yes |
| `docs/demos/<demo>/storyboard.md` | The plan the user approves (`references/storyboard-template.md`) | yes |
| `docs/demos/<demo>/parts/*.mjs` | One script per part (`references/part-template.mjs`) | yes |
| `docs/demos/<demo>/spec.json` | Clip order and trims for `build.py` | yes |
| `.claude/skills/lean-brand/` | The theme: `brand.json` and the logos | its own skill |
| `temp/demos/<demo>/` | Clips, tokens, saved API exchanges, review sheets | no (`temp/` is ignored) |
| The output MP4 | Where the config's `output` says | no (`*.mp4` is ignored) |

Never print or commit tokens, API keys or gateway keys. Token files live under `temp/`; API secrets come from environment variables (`"$NAME"` in a header value, see `send.mjs`).

## Setup (once per machine or project)

1. ffmpeg with libx264 (`ffmpeg -version`). If missing, ask before installing it (`brew install ffmpeg`).
2. Playwright: `lib.mjs` uses `seha-auth`'s install if present, otherwise `DEMO_PLAYWRIGHT` or a local install in `scripts/` (`npm install playwright`, ask first).
3. Python 3 with numpy and Pillow for `check.py`.
4. `docs/demos/demo.config.json`: create it from the project's env files and ask the user to confirm the values the first time.

## Workflow

### 1. Scope

Ask only what the request and the repo do not answer: which flow or sprint, environment, audience, language, roughly how long. Find the source scenarios (happy-scenarios docs, stories, an earlier storyboard) and the test users (`docs/seha-auth/users.json` with `seha-auth`).

### 2. Dry run, then storyboard

- Walk every step once **without recording** for each role (Playwright, no `recordVideo`), to learn the selectors and confirm each step passes on the environment today. Note anything that fails or looks wrong.
- Write `docs/demos/<demo>/storyboard.md`: parts in order, each step's action, caption and highlight, the data used, which roles share a sign-in, and what is left out and why. Apply `lessons.md` while writing it, not after.
- **Show the storyboard to the user and wait for approval.** This is where wording, order and scope get settled; changing a recorded video costs much more.

### 3. Data

Prepare the records the story needs before recording: realistic values, one record carried through the whole story. Use the app or the API where possible; use `db-test-setup` (snapshot first, restore after) only when the database must change directly, and say what changed.

### 4. Record

- Cards: `node scripts/cards.mjs temp/demos/<demo>/clips/00-intro.webm "<heading>" "<line>" [ms] [cover|section|closing]` (default `cover`); inside a part, `card(s, heading, sub, ms, "section")`.
- Each part: get a fresh token for its role with `seha-auth` into `temp/demos/<demo>/<role>.token`, then `node docs/demos/<demo>/parts/<NN>-<role>.mjs <token file> temp/demos/<demo>/clips/<NN>-<role>.webm`. Roles on different accounts can record in parallel; roles that share an account record one after another.
- Library (`scripts/lib.mjs`): `start`, `openApp`, `go`, `click`, `type`, `search` (types an identifier and highlights the field), `spot` (highlight with a label; moves the caption out of the way), `caption`, `card`, `step` (logs OK or FAIL and screenshots the failure), `finish`.
- API steps: send the real request with `scripts/send.mjs`, save the exchange, then show it with `scripts/postman.mjs` and go straight to the screen where the same identifier appears.
- A part whose `finish` reports `FAILED_STEPS` is not used. Fix the cause (data, timing, selector) and record that part again. If the step cannot pass on this environment, drop it from the storyboard and tell the user.
- A Cloudflare or bot check stops the run (`BlockedError`). Tell the user; never work around it.

### 5. Review the clips

Run `python3 -I scripts/check.py <clip>` on each clip (sheets go to `temp/demos/review/<clip name>/`) and look at the contact sheets yourself: covered values, empty tables, raw codes, odd data, captions that are wrong or lingering. Re-record the part for anything found. Do not blur, zoom or paint over frames.

### 6. Build and check

- `docs/demos/<demo>/spec.json` lists the clips in order (cover first); trims only where a part has dead time.
- `python3 -I scripts/build.py docs/demos/<demo>/spec.json <output.mp4>`
- `python3 -I scripts/check.py <output.mp4>`: no blanks, no flashes; look at the sheets once more.

### 7. Report

In chat: the video path and length, the parts with one line each, what was left out and why, any data changed and restored, and anything a viewer might still notice. Commit the storyboard, part scripts and spec only when the user asks (never the MP4 or anything under `temp/`).

## Redoing one part later

Get a fresh token, run that part's script again to the same clip name, rebuild with the same spec and check. If the part creates records that later parts show, the later parts must be recorded again too, or the numbers will not match. Say so and give the time before starting.
