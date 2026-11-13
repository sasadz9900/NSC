# NSC Asset Specifications & Optimization Guidelines

This document outlines the standard asset management protocols for **A Journey Inside NSC**.

---

## 1. Directory Structure

```
public/
├── assets/
│   ├── icons/             # Custom SVG brand marks and scientific iconography
│   └── images/            # High-resolution photography, textures, editorial graphics
│       ├── brand/         # Official NSC and University of Blida 1 crests/logos
│       ├── sections/      # Photographic assets organized by narrative section
│       └── ui/            # UI sprites, noise overlays, gradients
└── models/                # 3D assets, meshes, and environment maps
    ├── common/            # Shared shaders, environment maps (.hdr, .exr)
    └── specimens/         # Scientific 3D models (botanical, fossil, cellular)
```

---

## 2. 3D Model Standards

### 2.1 File Format
- **Standard:** Binary glTF (`.glb`).
- Do not use raw `.obj` or `.fbx` in production. Convert all source files to optimized `.glb`.

### 2.2 Geometry & Polycount Budgets
To guarantee 60 FPS across desktop and mobile devices:
- **Hero / Focal Specimen:** Maximum 35,000–50,000 triangles.
- **Secondary / Ambient Meshes:** Maximum 5,000–12,000 triangles.
- **Background Particles / Accents:** Instanced meshes (`THREE.InstancedMesh`) or buffer points (`THREE.Points`).
- **Total Scene Polycount:** Kept below 120,000 triangles simultaneously loaded in memory.

### 2.3 Geometry Compression
All `.glb` files must be compressed using DRACO or Meshopt compression:
```bash
# Example optimization via gltf-transform
npx @gltf-transform/cli optimize input.glb output.glb --draco.method edgebreaker
```
DRACO decoder scripts are automatically fetched by Drei's `useGLTF` from standard CDN endpoints or local `/draco/` fallbacks.

### 2.4 Origin & Transform Conventions
- **Pivot Point:** Centered at `(0, 0, 0)` of the object or bottom-center for standing models.
- **Scale:** Real-world normalized units where 1 unit = 1 meter.
- **Freeze Transforms:** All rotations and scales applied prior to export (`Scale: 1, 1, 1`, `Rotation: 0, 0, 0`).

---

## 3. Texture & Material Guidelines

### 3.1 Dimensions & Formats
- Textures must adhere to power-of-two dimensions (e.g., $1024 \times 1024$, $2048 \times 2048$).
- Max texture dimension for mobile tier: $1024 \times 1024$.
- Max texture dimension for desktop hero assets: $2048 \times 2048$.
- **Format:** Optimized WebP or JPG for standard maps; KTX2 / Basis Universal for high-fidelity GPU compressed textures.

### 3.2 PBR Workflow
- Use standard Metallic-Roughness PBR maps:
  - Base Color / Albedo (`_diffuse` or `_basecolor`)
  - Roughness + Metallic packed channel (`_roughness_metallic`)
  - Normal Map (`_normal` in OpenGL tangent format)
  - Ambient Occlusion (`_ao`)
  - Optional Emissive map (`_emissive`) for bioluminescent elements

---

## 4. 2D Photography & UI Imagery

### 4.1 Image Formats
- Prefer modern WebP or AVIF formats for photographic assets.
- SVG for logos, scientific symbols, and icons.
- Next.js Image component (`next/image`) must be used for automatic srcset, responsive sizing, and modern format negotiation.

### 4.2 Naming Conventions
Follow lowercase kebab-case with category prefix:
- `brand-nsc-crest-white.svg`
- `brand-blida1-emblem.svg`
- `section-origin-herbarium-01.webp`
- `section-discovery-microscope-specimen.webp`
- `model-fossil-ammonite.glb`
- `model-chloroplast-cell.glb`

---

## 5. Asset Preloading Strategy

- Critical hero 3D models should be preloaded using Drei's `useGLTF.preload("/models/...")`.
- Non-critical section assets must be lazy-loaded as the user scrolls into proximity using Intersection Observer or GSAP ScrollTrigger milestones.

