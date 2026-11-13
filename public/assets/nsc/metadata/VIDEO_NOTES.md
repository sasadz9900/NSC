# NSC Video & Audio Technical Notes (`ffprobe` + Frame Inspection)

> Audited directly via `ffprobe` and `ffmpeg` PNG frame extraction on `2026-11-11`.
> Neither `.mp4` source file carries a native container alpha channel (`pix_fmt = yuv420p`), so runtime rendering MUST keep Hero and Welcome pipelines strictly separated and use pre-matted transparent WebP sprite frames.

---

## 1. Side-by-Side Technical Comparison

| Property | Hero Motion Video | Welcome Waving Video | Welcome Greeting Audio |
| :--- | :--- | :--- | :--- |
| **Original Path** | `nsc-girl-motion.mp4` | `nsc-girl-wave-green.mp4` | `hi-there.mp3` |
| **Organized Copy** | `characters/hero/hero-girl-motion.mp4` | `characters/welcome/welcome-girl-wave-source.mp4` | `audio/greeting-hi-there.mp3` |
| **File Size** | 6,453,037 B (6.15 MB) | 3,470,510 B (3.31 MB) | 80,212 B (78.3 KB) |
| **SHA-256** | `7d081d0736f72e935b7f6d6c2a055a42f564c5f82df76a773abb001fc6518676` | `4f38954053612115013fe6d55ec5f7683feead1d0a5a99fae8fca8dd312f92bc` | `a9f8a0eb5476930626a510f2e0fad8012a8cd307183c4398118a0234751b9bcb` |
| **Container Format** | `mov,mp4,m4a,3gp,3g2,mj2` | `mov,mp4,m4a,3gp,3g2,mj2` | `mp3` |
| **Video Codec / PixFmt** | `h264` / `yuv420p` | `h264` / `yuv420p` | N/A |
| **Resolution & Aspect** | `1920x1080` (16:9 (~1.778)) | `1280x720` (16:9 (~1.778)) | N/A |
| **FPS (`r_frame_rate`)** | `24/1` (24 fps) | `24/1` (24 fps) | N/A |
| **Frame Count (`nb_frames`)** | `239` frames | `192` frames | N/A |
| **Duration / Bitrate** | `9.963 s` / `5,181,601 bps` | `8.043 s` / `3,452,098 bps` | `4.949 s` / `129,653 bps` |
| **Genuine Alpha Channel?** | **No** (`yuv420p`, warm cream studio backdrop `RGB ~225,220,215`) | **No** (`yuv420p`, white studio backdrop `RGB ~237..248` + brief gray frames) | N/A |
| **Audio Stream** | `aac`, `48000 Hz`, `2 ch` (`469` packets) | `aac`, `48000 Hz`, `2 ch` (`377` packets; cardboard SFX) | `mp3`, `48000 Hz`, `2 ch` |
| **Strict Section Owner** | **Hero Section ONLY** | **Welcome Section ONLY** | **Welcome Section ONLY** |

---

## 2. Detailed Visual Frame Analysis — `nsc-girl-motion.mp4` (Hero)

Extracted inspection PNGs live in `previews/video_frames/nsc-girl-motion/`:
- `t=0.05s` (`nsc-girl-motion_t0.05s.png`): Full cardboard robot girl smiling forward holding the craft-paper `"Start the Journey"` sign, corners `TL=(225,219,214)`, `TR=(225,223,224)`.
- `t=0.65s`..`2.49s`: Smoothly sweeps head downward and to viewer-left while keeping torso & `"Start the Journey"` cardboard plaque anchored.
- `t=4.98s`: Looks diagonally upward toward upper-right header region.
- `t=7.47s`..`9.81s`: Sweeps gaze downward/right and settles cleanly back toward center holding the plaque.

**Runtime Architecture (Hero):**
1. **Never cross-use in Welcome.**
2. **Pre-matted WebP RGBA delivery (`frames/*.webp` & `characters/hero/frames/*.webp`, `1280x720`)**:
   - `dense_pose_00.webp` .. `dense_pose_36.webp` (`37` smooth gaze poses)
   - `pose_left_1..3.webp`, `pose_center.webp`, `pose_right_1..3.webp`, `pose_down.webp`, `pose_nod.webp` (`pose_down.webp` provides the dedicated downward gaze pose; `pose_center.webp` is bit-identical SHA-256 to `dense_pose_18.webp`)
   - `welcome_00.webp` .. `welcome_14.webp` (`15` click-reaction nod/wave frames triggered on `"Start the Journey"`)

---

## 3. Detailed Visual Frame Analysis — `nsc-girl-wave-green.mp4` (Welcome)

**Important Findings:**
1. **Filename Misnomer (`-green`)**: Visual inspection of `previews/video_frames/nsc-girl-wave-green/` proves the background is **NOT** a green chromakey screen! Most clean frames sit on a **bright white studio paper backdrop** (`TL=(239,241,238)` at `t=0.05s`, `TL=(237,240,232)` at `t=2.01s..6.03s`). Only thin green chalk/paper outlines exist near the shoe/outline transitions on certain AI-generated frames.
2. **Matches User Reference (`media_1794425149770_dc8183ce.mp4`)**: Exact SHA-256 identity (`4f38954053612115013fe6d55ec5f7683feead1d0a5a99fae8fca8dd312f92bc`). Features the approved **oval-eyed cardboard girl** standing on green sneakers, blinking happily and waving her right arm (viewer left).
3. **Glitch Frame Defect Window (`0.65s – 0.92s`, raw frames `0..2` and `16..22`)**:
   - `nsc-girl-wave-green_t0.65s.png` exhibits a darker neutral gray backdrop (`TL=(155,154,147)`, `TR=(199,200,192)`) with a **red/yellow double-edge glitch halo** around her torso, legs, and raised arm.
   - Raw frames `0..2` contain black frame transitions.
4. **Approved Matted Sprite Output (`wave_green_frames/` & `characters/welcome/wave_green_frames/`)**:
   - Contains `idle.webp` + `wave_00.webp`..`wave_59.webp` (`61` transparent `560x548` WebP RGBA files).
   - White studio background is cleanly removed via flood-fill / edge feathering, **and raw glitch frames `0..2` and `16..22` have already been filtered out**.
   - Note duplicates inside `wave_green_frames/`: `idle.webp === wave_00.webp`, `wave_01..04.webp === wave_59..56.webp` (smooth return tail), and `wave_51.webp === wave_52.webp`.
5. **Obsolete Wave Sequence Warning (`wave_frames/`)**:
   - `wave_frames/wave_00..23.webp` (`540x960`) depict an **older orange square-eyed character** whose left elbow and waving hand are **cropped off at the right image boundary** (`wave_frames/wave_12.webp`). **DO NOT USE `wave_frames/` anywhere on the rebuilt Welcome page.**
