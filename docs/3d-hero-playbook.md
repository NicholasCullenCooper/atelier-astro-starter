# 3D Hero & Interactive Stage Playbook

A repeatable engineering system for building high-craft, 100% static, MIT-only Three.js heroes, blog 3D cutaways, and persistent slide stages without duplicating WebGL boilerplate.

## 1. Composable Module Architecture (`src/lib/three/`)
Always compose new 3D scenes from these three shared modules instead of re-writing boilerplate:

1. **`src/lib/three/stage.ts` (`createArchitecturalStage`)**
   - Manages `WebGLRenderer` (`ACESFilmicToneMapping`, `PCFSoftShadowMap`, `devicePixelRatio <= 2`, optional `alpha`, `preserveDrawingBuffer: true` for PNG export).
   - Provides dual-camera support (**Perspective** ↔ **True Orthographic Axonometric** via `setOrtho(true)`), smooth damped orbit + preset choreography (`focusView`), pointer raycasting (`pickHit`), `ResizeObserver`, `exportPng()`, and clean `dispose()`.
2. **`src/lib/three/textures.ts`**
   - Zero-asset procedural Canvas2D PBR textures: `makeSolarTexture`, `makeLimestoneTexture`, `makeTimberTexture`, `makeGlassGridTexture`, `makeGlowSpriteTexture`, `makeBrassTexture`, `makeConcreteTexture` (board-formed Béton Brut), and `makeHalftonePlateTexture` (Swiss halftone print screen).
   - Eliminates plastic flat-color primitives while keeping bundle size and external network calls at zero.
3. **`src/lib/three/primitives.ts`**
   - `addOutlinedMesh`: Attaches crisp `EdgesGeometry` drafting wireframes with `polygonOffset` to prevent z-fighting.
   - `registerExplodable`: Registers upper architectural/mechanical layers + dashed vertical datum lines for exploded axonometric views.
   - `createCardinalCompass`: Adds survey rings, vernier ticks, and a North pointer to the site baseplate.
   - `createHeliodonRig`: Adds a visible 3D solar arc and moving sun marker coupled directly to the directional shadow light.
   - `createGearMesh`: Generates true toothed clockwork/flywheel gears via `ExtrudeGeometry` with center bores.

## 2. Five-Step Recipe for Any New 3D Scene
1. **Boot the stage** with `createArchitecturalStage(THREE, canvas, signal, { initialView })` inside a Custom Element (`connectedCallback` + `AbortController` + `disconnectedCallback` cleanup).
2. **Define a swappable material registry** upfront (`model` / `blueprint` / `wireframe` or `dawn` / `noon` / `golden` / `night`) so render modes can swap colors and clear procedural `map` textures cleanly without rebuilding geometry.
3. **Compose landmarks from layered sub-groups** (plinth + core + detail + explodable crown/roof) rather than single primitive boxes. Tag clickable meshes via `userData` and register explodable groups with `registerExplodable`.
4. **Add one signature kinetic cue** (interlocking clockwork gears, reciprocating cylinder press carriage, spinning rotor, flowing canal shimmer, swaying proofs, or a moving heliodon sun marker) — always gated behind `prefers-reduced-motion: reduce`.
5. **Wire keyboard & build-time gating:** Bind `1–5` landmark presets, `0` overview, `O` ortho, `E` explode, `M/B/W` render modes, `P` PNG export, and gate homepage heroes at build time in `src/config/site.ts` so only **one** WebGL context mounts on `/`.

## 3. Hard-Won Visual Craft Learnings
- **Avoid flat solid boxes:** Pairing procedural Canvas2D grain/masonry/concrete/brass textures with `EdgesGeometry` (`polygonOffset: true`) immediately transforms simple geometry into an architectural or horological model.
- **Orthographic projection is an instant "wow" for architecture:** Switching from Perspective (`28°–34°` FOV) to `OrthographicCamera` turns any scene into a true Swiss/Bauhaus axonometric drawing where parallel lines stay parallel.
- **Make lighting instruments visible:** A directional light you can't see feels abstract; adding a 3D dashed Heliodon arch and sun marker makes scrubbing shadows intuitive and memorable.
- **Always dispose cleanly on Astro View Transitions:** Cancel `requestAnimationFrame`, call `stage.dispose()`, abort listeners via `AbortController`, and reset `document.body.style.overflow`.

## 4. Stress-Test Learnings (4 Active 3D Heroes on `src/lib/three/`)
After building `BauhausFarm`, `SolarpunkHomestead`, `BlueprintHouse`, and `OrreryObservatory` on the same toolkit (and cutting an early `BrutalistPrint` prototype):
- **Silhouette & motion hierarchy beat static boxes:** The Orrery immediately felt alive because it had nested rotational hierarchies (counter-rotating gears, orbiting planets + moons, gimbal rings) and a glowing internal light source. By contrast, a flat slab with grey concrete boxes felt static even with good textures.
- **Zero-asset procedural textures + custom geometry unlock distinct worlds:** Adding `makeBrassTexture` and `createGearMesh` unlocked horological steampunk with 0 KB of external `.glb`/`.png` assets.
- **Keep a single `swappableMats` array per scene:** Tracking `{ mat, modelHex, map, bpHex, wireHex }` lets `Model` / `Blueprint` / `Drafting` mode toggles strip and restore procedural textures in 5 lines with zero forgotten materials.
- **Next composability opportunity:** All active 3D heroes share the same topbar/inspector/5-button bottom bar pattern (`1–5`, `0`, `O`, `P`, `Expand`). Extracting a shared `<ArchHeroShell.astro>` wrapper will eliminate ~140 lines of repeated HTML/CSS per hero.
