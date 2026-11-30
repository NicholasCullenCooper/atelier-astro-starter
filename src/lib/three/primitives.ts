import type * as ThreeNS from 'three';

type THREE = typeof ThreeNS;

export interface ExplodableEntry {
  obj: ThreeNS.Object3D;
  restY: number;
  lift: number;
}

export function addOutlinedMesh(
  THREE: THREE,
  parent: ThreeNS.Object3D,
  geo: ThreeNS.BufferGeometry,
  mat: ThreeNS.Material,
  pos: [number, number, number] = [0, 0, 0],
  edgeMat?: ThreeNS.LineBasicMaterial,
  threshold = 18
) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, threshold), edgeMat);
    mesh.add(edges);
  }
  parent.add(mesh);
  return mesh;
}

export function registerExplodable(
  THREE: THREE,
  list: ExplodableEntry[],
  obj: ThreeNS.Object3D,
  lift: number,
  parent: ThreeNS.Object3D,
  guideMat: ThreeNS.LineDashedMaterial,
  guideOffsets: [number, number][] = []
) {
  list.push({ obj, restY: obj.position.y, lift });
  for (const [gx, gz] of guideOffsets) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(gx, 0, gz),
      new THREE.Vector3(gx, obj.position.y + lift + 0.45, gz),
    ]);
    const line = new THREE.Line(geo, guideMat);
    line.computeLineDistances();
    parent.add(line);
  }
}

export function createCardinalCompass(THREE: THREE, parent: ThreeNS.Object3D, radius = 11.4) {
  const group = new THREE.Group();
  const ringMat = new THREE.LineBasicMaterial({ color: 0x1648c4, transparent: true, opacity: 0.3 });
  const tickMat = new THREE.LineBasicMaterial({ color: 0xd63324, transparent: true, opacity: 0.65 });

  // Outer survey ring
  const pts: ThreeNS.Vector3[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.01, Math.sin(a) * radius));
  }
  group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ringMat));

  // Cardinal axis ticks (N/E/S/W) + 15-degree vernier ticks
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isCardinal = i % 6 === 0;
    const inner = radius - (isCardinal ? 0.65 : 0.25);
    const outer = radius + (isCardinal ? 0.45 : 0.08);
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(Math.cos(a) * inner, 0.015, Math.sin(a) * inner),
      new THREE.Vector3(Math.cos(a) * outer, 0.015, Math.sin(a) * outer),
    ]);
    group.add(new THREE.Line(geo, isCardinal ? tickMat : ringMat));
  }

  // North pointer triangle
  const northGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.02, -radius - 0.95),
    new THREE.Vector3(-0.26, 0.02, -radius - 0.42),
    new THREE.Vector3(0.26, 0.02, -radius - 0.42),
    new THREE.Vector3(0, 0.02, -radius - 0.95),
  ]);
  group.add(new THREE.Line(northGeo, tickMat));

  parent.add(group);
  return { group, ringMat, tickMat };
}

export function createHeliodonRig(THREE: THREE, scene: ThreeNS.Scene, arcRadius = 13.2) {
  const group = new THREE.Group();
  const arcPts: ThreeNS.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const deg = 12 + (i / 48) * 156;
    const rad = (deg * Math.PI) / 180;
    arcPts.push(new THREE.Vector3(Math.cos(rad) * arcRadius, Math.sin(rad) * arcRadius * 0.72 + 1.2, 6.2));
  }
  const arcMat = new THREE.LineDashedMaterial({ color: 0xdda019, dashSize: 0.32, gapSize: 0.2, transparent: true, opacity: 0.6 });
  const arcLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), arcMat);
  arcLine.computeLineDistances();
  group.add(arcLine);

  const sunMarkerMat = new THREE.MeshBasicMaterial({ color: 0xdda019 });
  const sunMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), sunMarkerMat);
  group.add(sunMarker);

  const haloMat = new THREE.LineBasicMaterial({ color: 0xd63324, transparent: true, opacity: 0.75 });
  const haloPts: ThreeNS.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    haloPts.push(new THREE.Vector3(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0));
  }
  const sunHalo = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(haloPts), haloMat);
  sunMarker.add(sunHalo);

  scene.add(group);

  const setSunAngle = (deg: number, sunLight: ThreeNS.DirectionalLight) => {
    const rad = (deg * Math.PI) / 180;
    const sx = Math.cos(rad) * arcRadius;
    const sy = Math.sin(rad) * arcRadius * 0.72 + 1.2;
    const sz = 6.2;
    sunMarker.position.set(sx, sy, sz);
    sunLight.position.set(sx * 1.65, sy * 1.85 + 3.5, sz * 2.1);
    return {
      alt: Math.round(Math.sin(rad) * 65 + 15),
      az: Math.round(70 + deg * 1.1),
    };
  };

  return { group, arcMat, sunMarker, sunMarkerMat, setSunAngle };
}

export function createGearMesh(
  THREE: THREE,
  outerRadius: number,
  teeth: number,
  thickness: number,
  mat: ThreeNS.Material,
  edgeMat?: ThreeNS.LineBasicMaterial
) {
  const innerR = outerRadius * 0.86;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.42;
    const a3 = a0 + step * 0.64;
    const a4 = a0 + step * 0.84;
    const x0 = Math.cos(a0) * innerR;
    const y0 = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, outerRadius * 0.28, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness / 2, 0);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat));
  }
  return mesh;
}
