# A Journey Inside NSC

> An interactive, immersive 3D digital journey inside the **Natural Sciences Club (NSC)**, University of Saad Dahlab Blida 1, Algeria.

---

## 1. Overview

**A Journey Inside NSC** is a spatial web experience presenting the legacy, research disciplines, expeditions, and scientific community of the Natural Sciences Club at the University of Blida 1.

The project pairs editorial typography with real-time 3D spatial environments, driven by scroll-synchronized choreography.

---

## 2. Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.4.5` | React Server Components, Turbopack, route optimization |
| **UI Runtime** | React & TypeScript | `19.3.0` / `5.x` | Strict type safety, component primitives, hooks |
| **Styling** | Tailwind CSS v4 | `4.x` | Semantic tokens, inline `@theme`, responsive layout |
| **3D Engine** | Three.js | `0.187.0` | WebGL2 rendering pipeline, PBR materials, lighting |
| **React Three** | `@react-three/fiber` | `9.8.2` | Declarative Three.js scene graph in React |
| **3D Helpers** | `@react-three/drei` | `10.7.9` | Camera controls, loaders, HTML overlays, abstractions |
| **Animation** | GSAP & ScrollTrigger | `3.15.1` | Scrubbed timelines, camera choreography, DOM pinning |
| **GSAP React** | `@gsap/react` | `2.1.2` | React lifecycle integration & automatic context revert |
| **Iconography** | Lucide React | `1.70.0` | Minimalist editorial interface icons |

---

## 3. Architecture & Directory Taxonomy

```
├── app/                        # App Router entry points & global styles
│   ├── globals.css             # Tailwind v4 theme tokens & CSS variables
│   ├── layout.tsx              # Root HTML layout, font setup, metadata
│   ├── page.tsx                # Status dashboard and phase overview
│   ├── loading.tsx             # Spatial initialization skeleton
│   ├── error.tsx               # Client error boundary
│   └── not-found.tsx           # 404 uncharted terrain page
├── components/                 # Reusable UI & 3D Components
│   ├── 3d/                     # Three.js & React Three Fiber components
│   │   ├── SceneCanvas.tsx     # Adaptive R3F canvas wrapper
│   │   ├── CanvasLoader.tsx    # 3D asset progress bar
│   │   ├── WebGLFallback.tsx   # Editorial non-WebGL / reduced-motion view
│   │   ├── SceneErrorBoundary.tsx # Error boundary for WebGL context failure
│   │   └── index.ts
│   ├── sections/               # Narrative landing page sections
│   │   ├── SectionWrapper.tsx  # Scroll landmark wrapper
│   │   └── index.ts
│   └── ui/                     # Interface components
│       ├── Button.tsx          # Accessible editorial button
│       ├── Badge.tsx           # Scientific specimen badge
│       ├── Container.tsx       # Standard width layout wrapper
│       └── index.ts
├── config/                     # Configuration & tokens
│   ├── site.ts                 # Club metadata & affiliation
│   ├── theme.ts                # Brand colors, easings, rendering bounds
│   └── sections.ts             # Narrative architectural landmarks
├── docs/                       # Technical documentation
│   ├── ARCHITECTURE.md         # System design & component models
│   ├── ASSETS.md               # 3D model, texture, and image protocols
│   └── DEVELOPMENT_PLAN.md     # Multi-phase execution roadmap
├── hooks/                      # Custom React hooks
│   ├── use-reduced-motion.ts   # Accessibility media query hook
│   ├── use-webgl-support.ts    # Hardware capabilities & GPU tiering
│   ├── use-window-size.ts      # SSR-safe responsive dimension tracker
│   ├── use-scroll-progress.ts  # GSAP ScrollTrigger reactive progress hook
│   └── use-mounted.ts          # Hydration mismatch prevention
├── lib/                        # Core utilities & shared logic
│   ├── utils.ts                # Tailwind class merger (clsx + twMerge)
│   ├── webgl.ts                # WebGL feature detection & GPU tiering
│   └── gsap.ts                 # GSAP & ScrollTrigger registration & cleanup
├── public/                     # Static assets
│   ├── assets/                 # Brand imagery and icons
│   └── models/                 # GLTF/GLB models and textures
└── types/                      # Shared TypeScript definitions
```

---

## 4. Key Architectural Safeguards

1. **SSR Isolation:** All 3D modules are marked with `"use client"` and safe for dynamic browser loading (`ssr: false`), preventing `window is not defined` hydration errors.
2. **GPU Tiering & Clamped DPR:** Device pixel ratio is clamped between $1.0\times$ and $2.0\times$ to avoid mobile GPU thermal throttling on high-DPI screens.
3. **Accessibility First:** Automatically honors `prefers-reduced-motion: reduce` by replacing animated 3D sequences with the static editorial `WebGLFallback`.
4. **GSAP Context Management:** All timelines use `gsap.context()` with clean automatic teardowns to eliminate ghost event listeners and memory leaks.
5. **No Render-Loop State Mutations:** Object positions and camera transforms are updated via direct object refs in `useFrame`, avoiding wasteful React re-renders.

---

## 5. Getting Started

### Prerequisites

- **Node.js:** `>= 18.17.0` (tested on Node v24)
- **Package Manager:** `npm` (bundled)

### Installation

```bash
# Clone the repository
git clone https://github.com/nsc-blida/journey-inside-nsc.git
cd journey-inside-nsc

# Install dependencies
npm install
```

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Quality Scripts

```bash
# Type check TypeScript without emitting files
npm run typecheck

# Run ESLint validation
npm run lint

# Build optimized production bundle
npm run build

# Start production server
npm start
```

---

## 6. Documentation References

For in-depth architectural and asset specifications, consult the project documentation:

- [System Architecture](docs/ARCHITECTURE.md)
- [Asset Standards & Optimization](docs/ASSETS.md)
- [Development Roadmap](docs/DEVELOPMENT_PLAN.md)

---

## 7. Affiliation

**Natural Sciences Club (NSC)**  
Faculty of Natural and Life Sciences  
University of Saad Dahlab Blida 1, Algeria
