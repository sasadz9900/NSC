# NSC Development Plan & Roadmap

Project: **A Journey Inside NSC**  
Target: Natural Sciences Club (NSC), University of Blida 1, Algeria

---

## Phase Summary

| Phase | Milestone | Scope & Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Initialization & Infrastructure** | Architecture setup, dependencies, design tokens, WebGL fallback, types, documentation | **Completed** |
| **Phase 2** | **3D Scene Foundations & Prototyping** | Camera path rig, specimen staging, lighting setup, Three.js shaders | *Next* |
| **Phase 3** | **Editorial Content & UI Sections** | Authentic club history, field activities, scientific domains, UI components | *Pending* |
| **Phase 4** | **Scroll Orchestration & Timeline Sync** | GSAP ScrollTrigger timeline binding 3D camera to DOM scroll sections | *Pending* |
| **Phase 5** | **Optimization, Accessibility & Launch** | DRACO compression, lighthouse audit, cross-device testing, deployment | *Pending* |

---

## Detailed Phases

### Phase 1: Initialization & Infrastructure (Current)
- [x] Initialized Next.js 16 with App Router, React 19, and TypeScript strict mode.
- [x] Installed compatible 3D & animation ecosystem (`three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `lucide-react`).
- [x] Established project directory taxonomy (`app/`, `components/3d/`, `components/sections/`, `components/ui/`, `hooks/`, `lib/`, `config/`, `docs/`, `types/`).
- [x] Implemented hardware capability detection (`checkWebGLSupport()`) and GPU tiering.
- [x] Built responsive R3F viewport wrapper (`SceneCanvas`) with clamped DPR and error boundary protection.
- [x] Created accessible fallback (`WebGLFallback`) respecting `prefers-reduced-motion`.
- [x] Configured natural science editorial design tokens and typography (`Cormorant Garamond`, `Geist`).
- [x] Structured development documentation and verified production build.

---

### Phase 2: 3D Scene Foundations & Prototyping
- [ ] Establish main scene stage (fog, ambient natural illumination, subtle particle dust).
- [ ] Create interactive camera controller with smooth lerping.
- [ ] Prototype specimen placeholders (e.g. organic cellular structure, crystalline geology).
- [ ] Configure custom GLSL materials (bioluminescent Fresnel glow, subtle organic subsurface scattering).
- [ ] Benchmark frame rate and draw calls on mobile and desktop devices.

---

### Phase 3: Editorial Content & UI Sections
- [ ] Receive and integrate authenticated club history and leadership roster from NSC team.
- [ ] Build landing page narrative sections using `SectionWrapper`:
  - `HeroSection`: Spatial entry and immersive club introduction.
  - `OriginSection`: Blida 1 academic heritage and scientific mission.
  - `DiscoverySection`: Biological, ecological, and earth science domains.
  - `InitiativesSection`: Seminars, exhibitions, and lab workshops.
  - `ExpeditionsSection`: Field exploration expeditions and ecological cataloging.
  - `ConnectSection`: Membership portal, contact routes, and community socials.
- [ ] Implement responsive navigational HUD and section progress indicator.

---

### Phase 4: Scroll Orchestration & Timeline Sync
- [ ] Connect GSAP ScrollTrigger timeline to page scroll progress.
- [ ] Interpolate camera position, lookAt target, and focal depth across section waypoints.
- [ ] Synchronize DOM typography reveals with 3D object focal transitions.
- [ ] Ensure non-blocking scrub physics and smooth touch-scroll damping on mobile.

---

### Phase 5: Optimization, Accessibility & Launch
- [ ] Perform DRACO / Meshopt geometry compression on all `.glb` assets.
- [ ] Implement adaptive asset preloading based on scroll velocity and network speed.
- [ ] Complete WCAG 2.1 AA accessibility audit (screen reader landmarks, color contrast, keyboard focus rings).
- [ ] Validate Core Web Vitals (LCP < 2.5s, CLS < 0.1, INP < 200ms).
- [ ] Deploy production release to staging host (e.g. Vercel or cloud container).

