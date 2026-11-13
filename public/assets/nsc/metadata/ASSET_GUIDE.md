# NSC Visual Asset Library — Complete Audit & Documentation Guide

> Generated programmatically from audited disk inspection on `2026-11-11`.
> Total audited source files under `public/assets/nsc/`: **173** (`170` images, `2` videos, `1` audio).
> Zero original files were deleted, renamed, or moved; clean curated copies live in organized subfolders.

---

## 1. Visual Contact Sheet & Directory Tree

- Contact Sheet Preview: [`previews/asset-contact-sheet.jpg`](../previews/asset-contact-sheet.jpg) (`2280x2318` JPEG with checkerboard alpha previews and color-coded status borders: Green = Approved, Blue = Reference/Mobile, Red = Defective/Obsolete)
- Machine-Readable Manifest: [`metadata/asset-manifest.json`](./asset-manifest.json)
- Video & Audio Telemetry: [`metadata/VIDEO_NOTES.md`](./VIDEO_NOTES.md)

```text
public/assets/nsc/
├── audio/ (1 files)
│   └── greeting-hi-there.mp3
├── backgrounds/ (8 files)
│   ├── hero-background.png
│   ├── hero-master-reference.png
│   ├── mobile-bottom-paper.webp
│   ├── mobile-flowers-corner.webp
│   ├── mobile-top-paper.webp
│   ├── welcome-scene-ambient-backdrop.webp
│   ├── welcome-scene-clean-plate.webp
│   └── welcome-scene-master.png
├── brand/ (4 files)
│   ├── join-us-badge.png
│   ├── nsc-logo.png
│   ├── welcome-logo-legacy.png
│   └── welcome-logo-mobile.webp
├── characters/ (2 subdirs)
│   ├── hero/ (2 files, 1 subdirs)
│   │   ├── frames/ (62 files)
│   │   ├── hero-girl-fallback.png
│   │   └── hero-girl-motion.mp4
│   └── welcome/ (2 files, 1 subdirs)
│       ├── wave_green_frames/ (61 files)
│       ├── welcome-girl-static-stand.png
│       └── welcome-girl-wave-source.mp4
├── frames/ (62 files)
├── interactive/ (6 files)
│   ├── Handcrafted String-Art Plaque with NSC .png
│   ├── nsc-keyboard-transparent.png
│   ├── nsc-keyboard.png
│   ├── wooden-club-sign-transparent.png
│   ├── wooden-club-sign.png
│   └── wooden-sign-master.webp
├── metadata/ (3 files)
│   ├── asset-manifest.json
│   ├── ASSET_GUIDE.md
│   └── VIDEO_NOTES.md
├── mobile/ (7 files)
│   ├── mobile-board.webp
│   ├── mobile-bottom-paper.webp
│   ├── mobile-flowers-corner.webp
│   ├── mobile-keyboard.webp
│   ├── mobile-logo.webp
│   ├── mobile-plaque.webp
│   └── mobile-top-paper.webp
├── objects/ (5 files)
│   ├── heart-keyboard-mobile.webp
│   ├── legacy-nsc-plaque-blue-hi-res.png
│   ├── nsc-plaque-blue-mobile.webp
│   ├── welcome-board-mobile.webp
│   └── wooden-sign-hanging.webp
├── previews/ (1 files, 2 subdirs)
│   ├── thumbs/ (24 files)
│   ├── video_frames/ (2 subdirs)
│   │   ├── nsc-girl-motion/ (6 files)
│   │   │   ├── nsc-girl-motion_t0.05s.png
│   │   │   ├── nsc-girl-motion_t0.65s.png
│   │   │   ├── nsc-girl-motion_t2.49s.png
│   │   │   ├── nsc-girl-motion_t4.98s.png
│   │   │   ├── nsc-girl-motion_t7.47s.png
│   │   │   └── nsc-girl-motion_t9.81s.png
│   │   └── nsc-girl-wave-green/ (6 files)
│   │       ├── nsc-girl-wave-green_t0.05s.png
│   │       ├── nsc-girl-wave-green_t0.65s.png
│   │       ├── nsc-girl-wave-green_t2.01s.png
│   │       ├── nsc-girl-wave-green_t4.02s.png
│   │       ├── nsc-girl-wave-green_t6.03s.png
│   │       └── nsc-girl-wave-green_t7.89s.png
│   └── asset-contact-sheet.jpg
├── wave_frames/ (24 files)
├── wave_green_frames/ (61 files)
├── Cardboard Robot Girl’s Journey Sign.png [ORIGINAL]
├── Crafty NS Club Chalkboard Welcome Scene.png [ORIGINAL]
├── Handcrafted Paper Collage Journey.png [ORIGINAL]
├── hi-there.mp3 [ORIGINAL]
├── join-us.png [ORIGINAL]
├── nsc-background.png [ORIGINAL]
├── nsc-girl-motion.mp4 [ORIGINAL]
├── nsc-girl-wave-green.mp4 [ORIGINAL]
├── nsc-girl.png [ORIGINAL]
├── nsc-logo.png [ORIGINAL]
├── welcome-ambient-backdrop.webp [ORIGINAL]
├── welcome-logo.png [ORIGINAL]
└── welcome-master-bg.webp [ORIGINAL]
```

### Audited Source Folder Totals (173 Original/Source Files)
- Root (`<root>`): **13** files (master art, Hero/Welcome videos, static cuts, brand marks, greeting MP3)
- `frames/`: **62** files (`1280x720` WebP RGBA — Hero cursor tracking + click sprites)
- `interactive/`: **6** files (wooden signs, keyboards, legacy high-res plaque)
- `mobile/`: **7** files (clean master-scene extractions for Welcome mobile portrait layout)
- `wave_frames/`: **24** files (**OBSOLETE** `540x960` orange square-eyed wave — do not use)
- `wave_green_frames/`: **61** files (**APPROVED** `560x548` oval-eyed Welcome girl `idle` + `wave_00..59`)

---

## 2. Architecture & Anti-Duplication Rules (CRITICAL)

### Hero Section (Page 1) — Strict Isolation
- **Background:** `/assets/nsc/backgrounds/hero-background.png` (original `nsc-background.png`, `1670x942` RGB). Already contains baked paper NS Club swirl, chalkboard doodles, sun, and corners.
- **Interactive Girl + "Start the Journey":** Powered by `/assets/nsc/characters/hero/frames/*.webp` (`1280x720` RGBA, sourced from `nsc-girl-motion.mp4`, **never** shared with Welcome). Static pre-load fallback is `/assets/nsc/characters/hero/hero-girl-fallback.png` (`Cardboard Robot Girl’s Journey Sign.png`).
- **Top Header Brand & CTA:** Left `/assets/nsc/brand/nsc-logo.png` (`209x258` RGBA), Right `/assets/nsc/brand/join-us-badge.png` (`join-us.png`, `1774x887` RGBA).

### Welcome Section (Page 2 Desktop) — Baked Master Scene Rule
- **Official Master Artwork:** `/assets/nsc/backgrounds/welcome-scene-master.png` (`Crafty NS Club Chalkboard Welcome Scene.png`, `1672x941` RGB).
- **Runtime Desktop Stage Plate:** `/assets/nsc/backgrounds/welcome-scene-clean-plate.webp` (`welcome-master-bg.webp`, `1672x941` RGB) over ultra-wide `/assets/nsc/backgrounds/welcome-scene-ambient-backdrop.webp` (`welcome-ambient-backdrop.webp`, `2240x941` RGB).
- **Already Baked Into Clean Desktop Plate (DO NOT OVERLAY OR DUPLICATE ON DESKTOP):**
  1. Top center `"NS Club"` logo & yellow chalk rays
  2. Upper-left Heart-Shaped Keyboard & rope
  3. Central `"Welcome to NSC"` framed chalkboard, flower garland & turquoise jellyfish
  4. Lower-right upright Blue `"N S C"` string-art plaque
  5. Corner pink/yellow hibiscus flowers, green leaves & science chalk doodles
- **ONLY Independent Decorative Object on Desktop:**
  - `/assets/nsc/objects/wooden-sign-hanging.webp` (original `interactive/wooden-sign-master.webp`, `301x353` RGBA, `44.71%` transparent).
  - Extracted exactly from `1672x941` box `[1207, 26, 1508, 379]`:
    - `left: 72.189%`, `top: 2.763%`, `width: 18.002%`, `height: 37.513%`
    - `transform-origin: 39.87% 0.57%` (top rope knot apex for natural pendulum sway)
    - Click/tap activates **NSC Girl wave (`characters/welcome/wave_green_frames/`)**, `"Hi there!"` speech bubble, and `/assets/nsc/audio/greeting-hi-there.mp3`.
- **Welcome Character Layer:**
  - `/assets/nsc/characters/welcome/wave_green_frames/idle.webp` + `wave_00..59.webp` (`560x548` RGBA, sourced from `nsc-girl-wave-green.mp4` with glitch frames removed).
  - Fallback static pose reference: `/assets/nsc/characters/welcome/welcome-girl-static-stand.png` (`nsc-girl.png`, `1089x1445` RGBA).

### Welcome Section (Page 2 Mobile Portrait)
- Instead of cropping the 16:9 desktop plate, compose portrait viewports cleanly using the master-matched transparent cutouts:
  - `backgrounds/mobile-top-paper.webp` (`1280x62` RGBA) & `backgrounds/mobile-bottom-paper.webp` (`1280x79` RGBA)
  - `backgrounds/mobile-flowers-corner.webp` (`225x376` RGBA)
  - `brand/welcome-logo-mobile.webp` (`350x158` RGBA)
  - `objects/welcome-board-mobile.webp` (`729x637` RGBA)
  - `objects/heart-keyboard-mobile.webp` (`325x276` RGBA)
  - `objects/nsc-plaque-blue-mobile.webp` (`179x368` RGBA)
  - `objects/wooden-sign-hanging.webp` (`301x353` RGBA — still interactive!)

---

## 3. Core Asset Inventory (Root, Interactive, Mobile, Audio & Videos)

| Original Path (`public/assets/nsc/...`) | Organized Path | Status | Dimensions / Specs | Alpha / Transparency | Website Section | Baked vs. Independent | Expected Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Cardboard Robot Girl’s Journey Sign.png` | `characters/hero/hero-girl-fallback.png` | `APPROVED_FALLBACK` | 1536x1024 (PNG) | RGBA (`59.9%` transparent) | Hero Section (Page 1) | Independent Character Fallback Layer | Initial SSR/pre-canvas placeholder before ChromaVideoCanvas finishes preloading dense Hero frames. |
| `Crafty NS Club Chalkboard Welcome Scene.png` | `backgrounds/welcome-scene-master.png` | `APPROVED_MASTER` | 1672x941 (PNG) | RGB (opaque, no alpha) | Welcome Section (Page 2 Desktop) | Official Master Reference (NS Club logo, heart keyboard, central Welcome to NSC chalkboard, flowers, jellyfish & blue NSC plaque are baked in; wooden hanging sign is also baked here) | Visual ground truth for Welcome desktop composition. Runtime desktop renders welcome-scene-clean-plate.webp so ONLY the swinging wooden sign overlays cleanly. |
| `Handcrafted Paper Collage Journey.png` | `backgrounds/hero-master-reference.png` | `REFERENCE_ONLY` | 1670x941 (PNG) | RGB (opaque, no alpha) | Hero Section (Page 1) | Un-split Master Reference (hero girl and sign baked in — DO NOT render directly) | Design reference only. Keep unused in runtime DOM so interactive Hero girl is never duplicated. |
| `hi-there.mp3` | `audio/greeting-hi-there.mp3` | `APPROVED` | MP3 (4.95s, 48 kHz, 2 ch) | Audio Only | Welcome Section (Page 2) | Independent Audio Track | Plays when user clicks/activates wooden hanging sign in Welcome section, synced with 'Hi there!' bubble and NSC Girl wave. |
| `join-us.png` | `brand/join-us-badge.png` | `APPROVED` | 1774x887 (PNG) | RGBA (`46.57%` transparent) | Shared Header (TopHeader Right CTA) | Independent UI CTA Asset | Top-right clickable header link opening official membership / Instagram destination with subtle hover opacity/lift. |
| `nsc-background.png` | `backgrounds/hero-background.png` | `APPROVED` | 1670x942 (PNG) | RGB (opaque, no alpha) | Hero Section (Page 1) | Background Layer (NS Club sun rays, torn paper borders & botanical corners baked; hero girl is independent canvas above) | Covers desktop Hero stage (object-cover, 16:9 ~1.773 aspect ratio) behind interactive ChromaVideoCanvas hero girl. |
| `nsc-girl-motion.mp4` | `characters/hero/hero-girl-motion.mp4` | `APPROVED_SOURCE_VIDEO` | 1920x1080 MP4 (h264, 24/1 fps, 9.96s) | No alpha (`yuv420p`) + AAC | Hero Section (Page 1 ONLY) | Source Video (converted into transparent WebP sprites under frames/ & characters/hero/frames/) | NEVER share with Welcome section. Runtime drives cursor-follow poses via baked transparent frames + nod/journey click reaction. |
| `nsc-girl-wave-green.mp4` | `characters/welcome/welcome-girl-wave-source.mp4` | `APPROVED_SOURCE_VIDEO` | 1280x720 MP4 (h264, 24/1 fps, 8.04s) | No alpha (`yuv420p`) + AAC | Welcome Section (Page 2 ONLY) | Source Video (pre-matted & glitch-filtered into characters/welcome/wave_green_frames/) | NEVER use on Hero. Triggers cheerful waving loop on wooden sign click alongside 'Hi there!' bubble + greeting audio. |
| `nsc-girl.png` | `characters/welcome/welcome-girl-static-stand.png` | `REFERENCE_FALLBACK` | 1089x1445 (PNG) | RGBA (`56.89%` transparent) | Welcome Section (Page 2 — Reference / High-Res Static Cutout) | Independent Character Still | Reference still & crisp static fallback matching the approved oval-eyed character model from nsc-girl-wave-green.mp4. |
| `nsc-logo.png` | `brand/nsc-logo.png` | `APPROVED` | 209x258 (PNG) | RGBA (`64.3%` transparent) | Shared Header & Footer (Hero TopHeader / Page Chrome) | Independent UI Brand Mark | Top-left transparent header mark linking to homepage / top anchor while preserving exact aspect ratio. |
| `welcome-ambient-backdrop.webp` | `backgrounds/welcome-scene-ambient-backdrop.webp` | `APPROVED` | 2240x941 (WEBP) | RGB (opaque, no alpha) | Welcome Section (Page 2 Desktop Ultra-Wide Ambient Gutter Fill) | Ambient Backdrop Fill (horizontally extended dark emerald chalkboard texture + top/bottom torn kraft paper borders) | Renders full-bleed behind the 16:9 Welcome stage on ultra-wide aspect ratios. |
| `welcome-logo.png` | `brand/welcome-logo-legacy.png` | `LEGACY_UNUSED` | 559x269 (PNG) | RGBA (`79.64%` transparent) | Legacy / Superseded | Obsolete Standalone Logo | Do not use on Welcome desktop (already baked into clean plate) or mobile (use mobile/mobile-logo.webp). |
| `welcome-master-bg.webp` | `backgrounds/welcome-scene-clean-plate.webp` | `APPROVED` | 1672x941 (WEBP) | RGB (opaque, no alpha) | Welcome Section (Page 2 Desktop) | Clean Desktop Background Plate (NS Club logo, heart keyboard, central board, science doodles, flowers & upright blue NSC plaque remain BAKED IN; ONLY the wooden hanging sign & ropes were seamlessly painted out) | Occupies centered 16:9 stage without cropping logo/keyboard/board; accepts objects/wooden-sign-hanging.webp at [x=72.189%, y=2.763%, w=18.002%, h=37.513%]. |
| `interactive/Handcrafted String-Art Plaque with NSC .png` | `objects/legacy-nsc-plaque-blue-hi-res.png` | `LEGACY_REFERENCE` | 1086x1448 (PNG) | RGBA (`43.47%` transparent) | Reference / Superseded by Master Artwork | Standalone High-Res Prop (Superseded by baked plaque on desktop & mobile-plaque.webp on mobile) | Keep as original reference only; avoid trailing-space URL in runtime DOM. |
| `interactive/nsc-keyboard-transparent.png` | _Not copied (legacy/defective)_ | `DEFECTIVE_DO_NOT_USE` | 1278x1230 (PNG) | RGBA (`44.36%` transparent) | Defective / Superseded | Broken Transparent Extraction | NEVER render in UI; preserved strictly for audit completeness. |
| `interactive/nsc-keyboard.png` | _Not copied (legacy/defective)_ | `LEGACY_SUPERSEDED` | 720x664 (PNG) | RGBA (`41.81%` transparent) | Legacy Interactive Prop | Legacy Standalone Cutout | Preserved as original; superseded by baked keyboard on desktop & mobile/mobile-keyboard.webp on mobile. |
| `interactive/wooden-club-sign-transparent.png` | _Not copied (legacy/defective)_ | `DEFECTIVE_DO_NOT_USE` | 1199x1312 (PNG) | RGBA (`34.26%` transparent) | Defective / Superseded | Broken Transparent Extraction | NEVER render in UI; preserved strictly for audit completeness. |
| `interactive/wooden-club-sign.png` | _Not copied (legacy/defective)_ | `LEGACY_SUPERSEDED` | 512x630 (PNG) | RGBA (`45.64%` transparent) | Legacy Interactive Prop | Legacy Standalone Cutout | Preserved as original; superseded by objects/wooden-sign-hanging.webp (interactive/wooden-sign-master.webp). |
| `interactive/wooden-sign-master.webp` | `objects/wooden-sign-hanging.webp` | `APPROVED` | 301x353 (WEBP) | RGBA (`44.71%` transparent) | Welcome Section (Page 2 Desktop & Mobile) | INDEPENDENT ANIMATED OBJECT (ONLY decorative prop separated from desktop master plate) | Gentle pendulum swing around top rope knot transform-origin (39.87% 0.57%); interactive click/tap target triggers NSC Girl wave + 'Hi there!' audio + speech bubble. |
| `mobile/mobile-board.webp` | `objects/welcome-board-mobile.webp` | `APPROVED_MOBILE` | 729x637 (WEBP) | RGBA (`9.67%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Mobile Cutout (ALREADY BAKED into desktop clean plate — DO NOT duplicate on desktop) | Displays cleanly without horizontal cropping on portrait viewports < 768px. |
| `mobile/mobile-bottom-paper.webp` | `backgrounds/mobile-bottom-paper.webp` | `APPROVED_MOBILE` | 1280x79 (WEBP) | RGBA (`32.88%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Decorative Edge Strip (Mobile Portrait Only) | Pinned along bottom edge of mobile Welcome composition. |
| `mobile/mobile-flowers-corner.webp` | `backgrounds/mobile-flowers-corner.webp` | `APPROVED_MOBILE` | 225x376 (WEBP) | RGBA (`33.56%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Decorative Accent (Mobile Portrait Only) | Decorative lower corner anchor in portrait mobile Welcome layout. |
| `mobile/mobile-keyboard.webp` | `objects/heart-keyboard-mobile.webp` | `APPROVED_MOBILE` | 325x276 (WEBP) | RGBA (`33.06%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Mobile Cutout (ALREADY BAKED into desktop clean plate — DO NOT duplicate on desktop) | Stationary visual accent in portrait mobile Welcome layout only. |
| `mobile/mobile-logo.webp` | `brand/welcome-logo-mobile.webp` | `APPROVED_MOBILE` | 350x158 (WEBP) | RGBA (`75.31%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Brand Header (Mobile Portrait Only — ALREADY BAKED into desktop master plate) | Top center header mark in mobile portrait layout ONLY; never double-layered on desktop. |
| `mobile/mobile-plaque.webp` | `objects/nsc-plaque-blue-mobile.webp` | `APPROVED_MOBILE` | 179x368 (WEBP) | RGBA (`2.44%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Mobile Cutout (ALREADY BAKED into desktop clean plate — DO NOT duplicate on desktop) | Stationary vertical accent in mobile portrait layout; solves earlier cropped-aspect bug. |
| `mobile/mobile-top-paper.webp` | `backgrounds/mobile-top-paper.webp` | `APPROVED_MOBILE` | 1280x62 (WEBP) | RGBA (`51.6%` transparent) | Welcome Section (Page 2 Mobile Portrait) | Independent Decorative Edge Strip (Mobile Portrait Only) | Pinned along top edge of mobile Welcome composition. |

---

## 4. Sprite Frame Sequences Summary

| Sequence Folder (`Original -> Organized`) | File Count | Dimensions & Format | Alpha / Transparency | Website Section | Expected Behavior & Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `frames/` → `characters/hero/frames/` | 62 files (`dense_pose_00..36`, `pose_*`, `welcome_00..14`) | `1280x720` (`WebP`) | Genuine RGBA (`52.42%–55.15%` transp) | **Hero Section (Page 1)** | Continuous 37-pose horizontal/vertical cursor gaze tracking + `pose_down.webp` + 15-frame `"Start the Journey"` click nod. |
| `wave_green_frames/` → `characters/welcome/wave_green_frames/` | 61 files (`idle.webp`, `wave_00..59.webp`) | `560x548` (`WebP`) | Genuine RGBA (`65.46%–66.85%` transp) | **Welcome Section (Page 2)** | Oval-eyed cardboard NSC Girl blinking & waving smoothly; glitch frames `16..22` already excluded. |
| `wave_frames/` → _NOT COPIED_ | 24 files (`wave_00..23.webp`) | `540x960` (`WebP`) | Genuine RGBA (`30.58%–33.65%` transp) | **OBSOLETE / DO NOT USE** | Old square-eyed orange girl with cropped left elbow & waving hand. Kept at original path only. |

---

## 5. Exact Duplicate Groups (Identical SHA-256)

1. **`frames/dense_pose_18.webp` === `frames/pose_center.webp`** (`sha256: 9b667405bd47...`) — Center neutral Hero gaze frame stored under both names for direct lookup vs. indexed sweep.
2. **`wave_green_frames/idle.webp` === `wave_green_frames/wave_00.webp`** (`sha256: 52b20b0a60cd...`) — Standing idle pose also serves as loop frame 00.
3. **`wave_green_frames/wave_01..04.webp` === `wave_green_frames/wave_59..56.webp`** (`cbc8c8f971f3`, `d1f8681b00e2`, `1ebe91b53b1b`, `7f381efd4542`) — Mirrored return frames at end of wave loop for seamless ease-back to `idle.webp`.
4. **`wave_green_frames/wave_51.webp` === `wave_green_frames/wave_52.webp`** (`ecc34389f77a...`) — Adjacent identical frame near loop settle.
5. **Uploaded video equivalence (outside repo):** User upload `media_1794425149770_dc8183ce.mp4` (`nsc-girl-wave-green_(2).mp4`) has identical SHA-256 (`4f3895405361...`) to `public/assets/nsc/nsc-girl-wave-green.mp4`.

---

## 6. Defective, Problematic & Legacy Missing Asset Report

### Defective / Problematic Originals (Preserved, Excluded from Approved UI)
- **`interactive/wooden-club-sign-transparent.png` (`1199x1312` RGBA)**: Contains a bottom wooden key-hook strip AND opaque white/gray checkerboard pixels trapped inside the triangle between the hanging ropes. Use **`objects/wooden-sign-hanging.webp`** instead.
- **`interactive/nsc-keyboard-transparent.png` (`1278x1230` RGBA)**: Contains opaque baked checkerboard artifacts between the top rope strands in the heart notch. On desktop the keyboard is already baked cleanly; on mobile use **`objects/heart-keyboard-mobile.webp`**.
- **`interactive/Handcrafted String-Art Plaque with NSC .png` (`1086x1448` RGBA)**: Filename contains a **trailing space before `.png`** (`...NSC .png`), making URL encoding error-prone. Copied safely to **`objects/legacy-nsc-plaque-blue-hi-res.png`** for reference; use baked plaque on desktop and **`objects/nsc-plaque-blue-mobile.webp`** on mobile.
- **`nsc-girl-wave-green.mp4`**: Misleading `-green` filename; actual background is white studio (`RGB ~237..248`) with a `0.65s..0.92s` gray halo defect (`frames 16..22`). Already resolved via `wave_green_frames/`.

### Legacy Paths No Longer Present on Disk
None of these legacy filenames exist inside `public/assets/nsc/`; all have verified approved replacements:
- `/assets/nsc/welcome-bg.jpg` / `/assets/nsc/welcome-bg.png` → replaced by `/assets/nsc/backgrounds/welcome-scene-clean-plate.webp`
- `/assets/nsc/welcome-board.png` → baked on desktop, `/assets/nsc/objects/welcome-board-mobile.webp` on mobile
- `/assets/nsc/nsc-girl-waving.webp` → `/assets/nsc/characters/welcome/wave_green_frames/idle.webp` + `wave_00..59.webp`
- `/assets/nsc/welcome-reference.jfif` → `/assets/nsc/backgrounds/welcome-scene-master.png` (`Crafty NS Club Chalkboard Welcome Scene.png`)
