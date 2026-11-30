import type * as ThreeNS from 'three';

type THREE = typeof ThreeNS;

export interface CameraPreset {
  th: number;
  ph: number;
  r: number;
  look: [number, number, number];
}

export interface StageOptions {
  fov?: number;
  initialView: CameraPreset;
  minRadius?: number;
  maxRadius?: number;
  autoRotateSpeed?: number;
  preserveDrawingBuffer?: boolean;
  alpha?: boolean;
}

export interface StageController {
  renderer: ThreeNS.WebGLRenderer;
  scene: ThreeNS.Scene;
  world: ThreeNS.Group;
  getActiveCamera: () => ThreeNS.PerspectiveCamera | ThreeNS.OrthographicCamera;
  isOrtho: () => boolean;
  setOrtho: (active: boolean) => void;
  focusView: (preset: CameraPreset) => void;
  setAutoRotatePaused: (paused: boolean) => void;
  resize: () => void;
  updateCamera: (ease: number) => void;
  pickHit: (hitMeshes: ThreeNS.Object3D[]) => ThreeNS.Intersection | undefined;
  exportPng: (filename?: string) => void;
  dispose: () => void;
}

export function createArchitecturalStage(
  THREE: THREE,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  opts: StageOptions,
  onClickCanvas?: () => void
): StageController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: opts.alpha ?? false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: opts.preserveDrawingBuffer ?? true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const world = new THREE.Group();
  scene.add(world);

  const perspCam = new THREE.PerspectiveCamera(opts.fov ?? 28, 1, 0.1, 240);
  const orthoCam = new THREE.OrthographicCamera(-12, 12, 7, -7, 0.1, 240);
  let useOrtho = false;

  let theta = opts.initialView.th;
  let phi = opts.initialView.ph;
  let radius = opts.initialView.r;
  let targetTheta = theta;
  let targetPhi = phi;
  let targetRadius = radius;
  const currentLook = new THREE.Vector3(...opts.initialView.look);
  const desiredLook = currentLook.clone();

  const minR = opts.minRadius ?? 9.5;
  const maxR = opts.maxRadius ?? 34;
  const autoSpeed = opts.autoRotateSpeed ?? 0.0003;
  let autoPaused = false;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-9, -9);
  let dragging = false;
  let dragDist = 0;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
  }, { signal });

  window.addEventListener('pointerup', () => {
    dragging = false;
  }, { signal });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (dragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      targetTheta -= dx * 0.006;
      targetPhi = Math.max(0.32, Math.min(1.38, targetPhi - dy * 0.0045));
    }
  }, { signal });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetRadius = Math.max(minR, Math.min(maxR, targetRadius + e.deltaY * 0.015));
  }, { passive: false, signal });

  canvas.addEventListener('click', () => {
    if (dragDist > 6) return;
    onClickCanvas?.();
  }, { signal });

  const updateOrthoFrustum = (aspect: number) => {
    const frustumH = radius * 0.56;
    orthoCam.left = (-frustumH * aspect) / 2;
    orthoCam.right = (frustumH * aspect) / 2;
    orthoCam.top = frustumH / 2;
    orthoCam.bottom = -frustumH / 2;
    orthoCam.updateProjectionMatrix();
  };

  const resize = () => {
    const wrap = canvas.parentElement;
    if (!wrap) return;
    const w = wrap.clientWidth || 800;
    const h = wrap.clientHeight || 540;
    const aspect = w / Math.max(1, h);
    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();
    updateOrthoFrustum(aspect);
    renderer.setSize(w, h, false);
  };

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (canvas.parentElement) ro?.observe(canvas.parentElement);
  window.addEventListener('resize', resize, { signal });
  resize();

  const getActiveCamera = () => (useOrtho ? orthoCam : perspCam);

  return {
    renderer,
    scene,
    world,
    getActiveCamera,
    isOrtho: () => useOrtho,
    setOrtho(active: boolean) {
      useOrtho = active;
      resize();
    },
    focusView(preset: CameraPreset) {
      targetTheta = preset.th;
      targetPhi = preset.ph;
      targetRadius = preset.r;
      desiredLook.set(...preset.look);
    },
    setAutoRotatePaused(paused: boolean) {
      autoPaused = paused;
    },
    resize,
    updateCamera(ease: number) {
      if (!autoPaused && !dragging) targetTheta += autoSpeed;
      theta += (targetTheta - theta) * ease;
      phi += (targetPhi - phi) * ease;
      radius += (targetRadius - radius) * ease;
      currentLook.lerp(desiredLook, ease);

      const cam = getActiveCamera();
      if (useOrtho) {
        const aspect = (canvas.clientWidth || 800) / Math.max(1, canvas.clientHeight || 540);
        updateOrthoFrustum(aspect);
      }
      cam.position.set(
        currentLook.x + radius * Math.sin(phi) * Math.sin(theta),
        currentLook.y + radius * Math.cos(phi),
        currentLook.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      cam.lookAt(currentLook);
    },
    pickHit(hitMeshes: ThreeNS.Object3D[]) {
      raycaster.setFromCamera(pointer, getActiveCamera());
      return raycaster.intersectObjects(hitMeshes)[0];
    },
    exportPng(filename = 'architectural-model.png') {
      renderer.render(scene, getActiveCamera());
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = filename;
      a.click();
    },
    dispose() {
      ro?.disconnect();
      renderer.dispose();
    },
  };
}
