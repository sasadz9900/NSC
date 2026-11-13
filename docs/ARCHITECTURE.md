# NSC Architecture & Technical Specifications

## 1. System Overview

**A Journey Inside NSC** is an immersive, interactive 3D digital experience designed for the Natural Sciences Club (NSC) of the University of Saad Dahlab Blida 1, Algeria. The project bridges web development with WebGL spatial choreography, blending an editorial scientific narrative with real-time 3D environments.

```
┌─────────────────────────────────────────────────────────────┐
│                   Next.js 16 App Router                     │
│  (Streaming SSR, Server Components, Route Segment Config)   │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
               ▼                               ▼
    ┌──────────────────────┐       ┌──────────────────────┐
    │   Editorial DOM UI   │       │   3D Spatial View    │
    │  - Semantic Sections │       │  - SceneCanvas (R3F) │
    │  - Narrative Text    │       │  - Drei Controls     │
    │  - UI Badges/Buttons │       │  - WebGL2 Pipeline   │
    └──────────┬───────────┘       └───────────┬──────────┘
               │                               │
               └───────────────┬───────────────┘
                               │
                               ▼
               ┌───────────────────────────────┐
               │    GSAP + ScrollTrigger       │
               │  - Scrubbed Timeline Binding  │
               │  - Camera Path Interpolation  │
               │  - DOM Section Pinning        │
               └───────────────────────────────┘
```

---

## 2. Directory Taxonomy

The repository adheres to a strict modular taxonomy:

```
├── app/                        # Next.js App Router entry points
│   ├── globals.css             # Tailwind v4 theme tokens & base styles
│   ├── layout.tsx              # Root layout, Google fonts, metadata
│   ├── page.tsx                # Primary experience landing page
│   ├── loading.tsx             # Initial loading state skeleton
│   ├── error.tsx               # Client error boundary
│   └── not-found.tsx           # 404 uncharted terrain page
├── components/                 # Reusable UI & Spatial Components
│   ├── 3d/                     # Three.js & React Three Fiber components
│   │   ├── SceneCanvas.tsx     # Viewport with DPR clamping & tier adaptivity
│   │   ├── CanvasLoader.tsx    # Asset loading progress indicator
│   │   ├── WebGLFallback.tsx   # Editorial non-3D fallback UI
│   │   ├── SceneErrorBoundary.tsx # Error boundary for 3D context failure
│   │   └── index.ts            # Component exports
│   ├── sections/               # Narrative landing page sections
│   │   ├── SectionWrapper.tsx  # Scroll landmark wrapper
│   │   └── index.ts
│   └── ui/                     # Primitives & editorial UI elements
│       ├── Button.tsx          # Accessible editorial button
│       ├── Badge.tsx           # Specimen & status badge
│       ├── Container.tsx       # Standard width layout wrapper
│       └── index.ts
├── config/                     # Static configuration & system metadata
│   ├── site.ts                 # Club metadata, institution, URLs
│   ├── theme.ts                # Palette tokens, easing curves, rendering bounds
│   └── sections.ts             # Narrative architectural landmarks
├── docs/                       # Engineering & architectural documentation
│   ├── ARCHITECTURE.md         # System architecture & component model
│   ├── ASSETS.md               # Asset specifications, formats, pipelines
│   └── DEVELOPMENT_PLAN.md     # Multi-phase execution roadmap
├── hooks/                      # Custom React hooks
│   ├── use-reduced-motion.ts   # Accessibility media query listener
│   ├── use-webgl-support.ts    # Hardware capabilities & GPU tier hook
│   ├── use-window-size.ts      # SSR-safe responsive dimension tracker
│   ├── use-scroll-progress.ts  # GSAP ScrollTrigger reactive progress hook
│   └── use-mounted.ts          # Hydration mismatch prevention
├── lib/                        # Core utilities & shared runtime modules
│   ├── utils.ts                # Tailwind clsx + twMerge utility
│   ├── webgl.ts                # WebGL feature detection & GPU tiering
│   └── gsap.ts                 # GSAP & ScrollTrigger registration & cleanup
├── public/                     # Static assets
│   ├── assets/                 # Brand imagery, photography, SVG icons
│   │   ├── icons/
│   │   └── images/
│   └── models/                 # GLTF/GLB models, DRACO meshes, textures
└── types/                      # Shared TypeScript type definitions
    ├── 3d.ts                   # Camera, GPU tier, canvas props
    ├── animation.ts            # ScrollTrigger options, transitions
    ├── navigation.ts           # Navigation items, section keys
    └── theme.ts                # Brand colors, easings, themes
```

---

## 3. Rendering Strategy & Hybrid Architecture

1. **Server-Side Rendering (SSR) Isolation:**
   - Three.js, Canvas, and GSAP require browser APIs (`window`, `document`, WebGL context).
   - All 3D modules are marked with `"use client"` and wrapped in dynamic loaders (`ssr: false`) when consumed by Server Components.
   - The Root Layout and base page skeleton render statically on the server for zero Layout Shift (CLS) and fast First Contentful Paint (FCP).

2. **Adaptive DPR & GPU Tiering:**
   - Mobile and low-end devices can overheat or drop frames if rendering full-resolution canvases on Retina displays ($3\times$ DPR).
   - `SceneCanvas` queries `checkWebGLSupport()`:
     - `tier: "low"`: DPR locked at `1.0`, antialiasing disabled.
     - `tier: "medium"`: DPR clamped at `[1.0, 1.5]`.
     - `tier: "high"`: DPR clamped at `[1.0, 2.0]`.

3. **Accessibility & Reduced Motion:**
   - When `prefers-reduced-motion: reduce` is active, 3D camera animations and heavy spatial interactions are disabled.
   - `SceneCanvas` conditionally renders the static editorial `WebGLFallback` component, ensuring the full narrative is legible without disorientation.

---

## 4. Animation & Timeline Orchestration

- **GSAP Context Management:**
  - Every GSAP animation timeline is registered within a `gsap.context()`.
  - When React components unmount, `ctx.revert()` tears down all ScrollTrigger listeners and returns elements to their initial state, preventing memory leaks and ghost scrubbers.

- **Render Loop Decoupling:**
  - React state is **never** updated inside Three.js `useFrame` render loops.
  - Camera coordinates and object transforms are updated via direct object mutations (`ref.current.position.set(...)`) or lerping vectors, eliminating wasteful React re-render cycles.

---

## 5. Error Resilience

1. **SceneErrorBoundary:**
   - Wraps the `<Canvas>` tree.
   - Catches WebGL context losses (`WEBGL_lose_context`), shader compilation errors, and out-of-memory crashes without unmounting navigation or editorial text.
2. **Context Loss Recovery:**
   - Listens to `webglcontextlost` and invokes event cancellation (`event.preventDefault()`) to signal browser recovery.

