# 3D Hero & Interactive Stage Playbook

A repeatable engineering system for building high-craft, 100% static, MIT-only Three.js heroes, blog 3D cutaways, and persistent slide stages without duplicating WebGL boilerplate.

## 1. Composable Module Architecture (`src/lib/three/`)
Always compose new 3D scenes from these three shared modules instead of re-writing boilerplate:

1. **`src/lib/three/stage.ts` (`createArchitecturalStage`)**
   - Manages `WebGLRenderer` (`ACESFilmicToneMapping`, `PCFSoftShadowMap`, `devicePixelRatio <= 2`, `preserveDrawingBuffer: true` for PNG export).
   - Provides dual-camera support (**Perspective** ↔ **True Orthographic Axonometric** via `setOrtho(true)`), smooth damped orbit + preset choreography (`focusView`), pointer raycasting (`pickHit`), `ResizeObserver`, `exportPng()`, and clean `dispose()`.
2. **`src/lib/three/textures.ts`**
   - Zero-asset procedural Canvas2D PBR textures (`makeSolarTexture`, `makeLimestoneTexture`, `makeTimberTexture`, `makeGlassGridTexture`).
   - Eliminates plastic flat-color primitives while keeping bundle size and external network calls at zero.
3. **`src/lib/three/primitives.ts`**
   - `addOutlinedMesh`: Attaches crisp `EdgesGeometry` drafting wireframes with `polygonOffset` to prevent z-fighting.
   - `registerExplodable`: Registers upper architectural layers + dashed vertical datum lines for exploded axonometric views.
   - `createCardinalCompass`: Adds survey rings, vernier ticks, and a North pointer to the site baseplate.
   - `createHeliodonRig`: Adds a visible 3D solar arc and moving sun marker coupled directly to the directional shadow light.

## 2. Five-Step Recipe for Any New 3D Scene
1. **Boot the stage** with `createArchitecturalStage(THREE, canvas, signal, { initialView })` inside a Custom Element (`connectedCallback` + `AbortController` + `disconnectedCallback` cleanup).
2. **Define swappable material palettes** upfront (`model` / `blueprint` / `wireframe` or `dawn` / `noon` / `golden` / `night`) so render modes can swap cleanly without rebuilding geometry.
3. **Compose landmarks from layered sub-groups** (plinth + core + glazing + explodable roof) rather than single primitive boxes. Tag clickable meshes via `userData` and register explodable roof/crown groups with `registerExplodable`.
4. **Add one living environmental cue** (spinning rotor, flowing canal shimmer, drifting clouds, wind-swaying instanced grass, or a moving heliodon sun marker) — always gated behind `prefers-reduced-motion: reduce`.
5. **Wire keyboard & build-time gating:** Bind `1–5` landmark presets, `0` overview, `O` ortho, `E` explode, `P` PNG export, and gate homepage heroes at build time in `src/config/site.ts` so only **one** WebGL context mounts on `/`.

## 3. Hard-Won Visual Craft Learnings
- **Avoid flat solid boxes:** Pairing procedural Canvas2D grain/masonry/solar textures with `EdgesGeometry` (`polygonOffset: true`) immediately transforms simple geometry into an architectural model.
- **Orthographic projection is an instant "wow" for architecture:** Switching from Perspective (`28°` FOV) to `OrthographicCamera` turns any scene into a true Swiss/Bauhaus axonometric drawing where parallel lines stay parallel.
- **Make lighting instruments visible:** A directional light you can't see feels abstract; adding a 3D dashed Heliodon arch and sun marker makes scrubbing shadows intuitive and memorable.
- **Always dispose cleanly on Astro View Transitions:** Cancel `requestAnimationFrame`, call `stage.dispose()`, abort listeners via `AbortController`, and reset `document.body.style.overflow`.
