import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ═══════════════════════════════════════════════
   IM·100 — procedural smart water meter
   Returns { group, parts, anchors, materials }
   ═══════════════════════════════════════════════ */

function makeLcdTexture() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 352;
  const x = c.getContext('2d');

  // panel background
  const grad = x.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#0a1120');
  grad.addColorStop(1, '#070c17');
  x.fillStyle = grad;
  x.fillRect(0, 0, c.width, c.height);

  // faint pixel grid
  x.strokeStyle = 'rgba(255,255,255,0.035)';
  x.lineWidth = 1;
  for (let i = 0; i < c.width; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, c.height); x.stroke(); }
  for (let i = 0; i < c.height; i += 12) { x.beginPath(); x.moveTo(0, i); x.lineTo(c.width, i); x.stroke(); }

  // header
  x.fillStyle = '#d42a2a';
  x.font = '600 30px Sora, sans-serif';
  x.fillText('intrinsic', 34, 58);
  x.fillStyle = 'rgba(244,239,231,0.5)';
  x.font = '400 20px Sora, sans-serif';
  x.fillText('IM·100  SMART METER', 210, 56);
  x.fillStyle = '#4ee3a1';
  x.beginPath(); x.arc(716, 46, 8, 0, Math.PI * 2); x.fill();

  // totaliser
  x.fillStyle = 'rgba(244,239,231,0.42)';
  x.font = '400 22px Sora, sans-serif';
  x.fillText('TOTALISER  m³', 34, 122);
  x.fillStyle = '#f4efe7';
  x.font = '500 108px "Fraunces", Georgia, serif';
  x.fillText('00123456', 30, 232);

  // sub-readouts
  x.fillStyle = 'rgba(244,239,231,0.4)';
  x.font = '400 22px Sora, sans-serif';
  x.fillText('FLOW  1.24 m³/h', 34, 300);
  x.fillStyle = '#4ee3a1';
  x.fillText('● NB-IoT  RSSI −71 dBm', 340, 300);
  x.fillStyle = '#d42a2a';
  x.fillRect(0, c.height - 6, c.width, 6);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function buildMeter() {
  /* ── Materials ─────────────────────────────── */
  const mats = {
    bronze: new THREE.MeshStandardMaterial({ color: 0xb9894a, metalness: 1, roughness: 0.34 }),
    bronzeDark: new THREE.MeshStandardMaterial({ color: 0x8a6535, metalness: 1, roughness: 0.46 }),
    shell: new THREE.MeshStandardMaterial({ color: 0x2a4378, metalness: 0.55, roughness: 0.3 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x12151d, metalness: 0.15, roughness: 0.62 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0xd42a2a, metalness: 0, roughness: 0.92 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x17402c, metalness: 0.1, roughness: 0.75 }),
    chip: new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.4, roughness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0, roughness: 0.05,
      transmission: 0.94, thickness: 0.25, ior: 1.45, transparent: true,
    }),
    cable: new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.2, roughness: 0.7 }),
    led: new THREE.MeshBasicMaterial({ color: 0x4ee3a1, toneMapped: false }),
  };

  const lcdMat = new THREE.MeshBasicMaterial({ map: makeLcdTexture(), toneMapped: false });

  const group = new THREE.Group();
  const parts = {};   // name -> { meshes:[{mesh, dir}], group }
  const anchors = {};

  const addPart = (name, meshes) => {
    const g = new THREE.Group();
    const list = [];
    meshes.forEach(({ mesh, dir }) => { g.add(mesh); list.push({ mesh, dir: new THREE.Vector3(...dir) }); });
    parts[name] = { group: g, meshes: list };
    group.add(g);
    return g;
  };

  const anchor = (name, parent, pos) => {
    const o = new THREE.Object3D();
    o.position.set(...pos);
    parent.add(o);
    anchors[name] = o;
    return o;
  };

  /* ── 07 · Bronze body ──────────────────────── */
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 56), mats.bronze);
  bodyMesh.rotation.z = Math.PI / 2;
  const bandL = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.03, 14, 56), mats.bronzeDark);
  bandL.rotation.y = Math.PI / 2; bandL.position.x = -0.3;
  const bandR = bandL.clone(); bandR.position.x = 0.3;
  const stamp = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.34, 56), mats.bronzeDark);
  stamp.rotation.z = Math.PI / 2; stamp.position.x = -0.05;
  const bodyG = addPart('body', [
    { mesh: bodyMesh, dir: [0, -0.6, 0] },
    { mesh: bandL, dir: [0, -0.6, 0] },
    { mesh: bandR, dir: [0, -0.6, 0] },
    { mesh: stamp, dir: [0, -0.6, 0] },
  ]);
  anchor('body', bodyG, [0.34, -0.3, 0.34]);

  /* ── 08 · Inlet strainer + adapter ─────────── */
  const strainer = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.34, 28, 1, true), mats.bronzeDark);
  strainer.rotation.z = Math.PI / 2; strainer.position.x = -0.78;
  const strainerCap = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28), mats.bronzeDark);
  strainerCap.rotation.y = -Math.PI / 2; strainerCap.position.x = -0.95;
  const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 40), mats.bronze);
  inlet.rotation.z = Math.PI / 2; inlet.position.x = -1.06;
  addPart('inlet', [
    { mesh: strainer, dir: [-1.5, -0.05, 0] },
    { mesh: strainerCap, dir: [-1.5, -0.05, 0] },
    { mesh: inlet, dir: [-1.5, -0.05, 0] },
  ]);

  /* ── 09 · Union nuts ───────────────────────── */
  const nutGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.26, 6);
  const nutL = new THREE.Mesh(nutGeo, mats.bronzeDark);
  nutL.rotation.z = Math.PI / 2; nutL.position.x = -0.76;
  const nutR = new THREE.Mesh(nutGeo, mats.bronzeDark);
  nutR.rotation.z = Math.PI / 2; nutR.position.x = 0.76;
  addPart('nuts', [
    { mesh: nutL, dir: [-1.05, 0, 0] },
    { mesh: nutR, dir: [1.05, 0, 0] },
  ]);

  /* ── 10 · Outlet adapter ───────────────────── */
  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 40), mats.bronze);
  outlet.rotation.z = Math.PI / 2; outlet.position.x = 1.06;
  const outletLip = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 40), mats.bronzeDark);
  outletLip.rotation.z = Math.PI / 2; outletLip.position.x = 1.24;
  addPart('outlet', [
    { mesh: outlet, dir: [1.5, -0.05, 0] },
    { mesh: outletLip, dir: [1.5, -0.05, 0] },
  ]);

  /* ── 05 · Main seal ring ───────────────────── */
  const seal = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 16, 64), mats.rubber);
  seal.rotation.y = Math.PI / 2; seal.position.x = 0.5;
  addPart('seal', [{ mesh: seal, dir: [0.8, 0.2, 0] }]);

  /* ── 06 · Metering chamber ─────────────────── */
  const chamber = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.2, 56), mats.bronze);
  chamber.position.y = 0.44;
  const chamberRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 14, 56), mats.bronzeDark);
  chamberRim.rotation.x = Math.PI / 2; chamberRim.position.y = 0.54;
  const chamberGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 48), mats.glass);
  chamberGlass.position.y = 0.545;
  addPart('chamber', [
    { mesh: chamber, dir: [0, 0.4, 0] },
    { mesh: chamberRim, dir: [0, 0.4, 0] },
    { mesh: chamberGlass, dir: [0, 0.4, 0] },
  ]);

  /* ── 02 · Telemetry PCB ────────────────────── */
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.035, 0.62), mats.pcb);
  pcb.position.y = 0.78;
  const chip1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.16), mats.chip);
  chip1.position.set(-0.16, 0.82, 0.04);
  const chip2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.1), mats.chip);
  chip2.position.set(0.14, 0.815, -0.1);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 24), mats.bronzeDark);
  coil.position.set(0.3, 0.83, 0.12);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 16), mats.led);
  led.position.set(-0.38, 0.83, 0.2);
  addPart('pcb', [
    { mesh: pcb, dir: [0, 1.1, -0.18] },
    { mesh: chip1, dir: [0, 1.1, -0.18] },
    { mesh: chip2, dir: [0, 1.1, -0.18] },
    { mesh: coil, dir: [0, 1.1, -0.18] },
    { mesh: led, dir: [0, 1.1, -0.18] },
  ]);

  /* ── 04 · Electronics shell (configurable finish) ── */
  const shellMesh = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.52, 0.86, 5, 0.09), mats.shell);
  shellMesh.position.y = 0.9;
  const shellLip = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.1, 0.92, 4, 0.05), mats.plastic);
  shellLip.position.y = 0.66;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({
    color: 0xf4efe7, toneMapped: false,
  }));
  badge.position.set(-0.36, 0.98, 0.437);
  addPart('shell', [
    { mesh: shellMesh, dir: [0, 0.66, 0] },
    { mesh: shellLip, dir: [0, 0.66, 0] },
    { mesh: badge, dir: [0, 0.66, 0] },
  ]);
  anchor('shell', parts.shell.group, [0.6, 0.16, 0.44]);

  /* ── 03 · LCD register ─────────────────────── */
  const lcdFrame = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.4, 0.1, 4, 0.05), mats.plastic);
  lcdFrame.position.set(0, 0.92, 0.4);
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.34), lcdMat);
  lcdScreen.position.set(0, 0.92, 0.456);
  const lcdGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.37), mats.glass);
  lcdGlass.position.set(0, 0.92, 0.47);
  const lcdG = addPart('lcd', [
    { mesh: lcdFrame, dir: [0, 0.98, 0.22] },
    { mesh: lcdScreen, dir: [0, 0.98, 0.22] },
    { mesh: lcdGlass, dir: [0, 0.98, 0.22] },
  ]);
  anchor('lcd', lcdG, [0, 0.92, 0.52]);

  /* ── 01 · Antenna module ───────────────────── */
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 24), mats.plastic);
  antBase.position.set(-0.42, 1.16, -0.2);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.4, 20), mats.plastic);
  antRod.position.set(-0.46, 1.4, -0.22); antRod.rotation.z = 0.16;
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 20), mats.rubber);
  antTip.position.set(-0.49, 1.6, -0.23);
  const antG = addPart('antenna', [
    { mesh: antBase, dir: [0, 1.55, -0.35] },
    { mesh: antRod, dir: [0, 1.55, -0.35] },
    { mesh: antTip, dir: [0, 1.55, -0.35] },
  ]);
  anchor('antenna', antG, [-0.5, 1.66, -0.24]);

  /* ── 11 · Pulse output tail ────────────────── */
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.5, 0.62, -0.3),
    new THREE.Vector3(0.85, 0.5, -0.5),
    new THREE.Vector3(1.1, 0.15, -0.6),
    new THREE.Vector3(1.24, -0.28, -0.55),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.038, 14, false), mats.cable);
  const plug = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.2, 0.14, 3, 0.03), mats.plastic);
  plug.position.set(1.24, -0.38, -0.55);
  const plugTip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 14), mats.bronzeDark);
  plugTip.position.set(1.24, -0.5, -0.55);
  const tailG = addPart('tail', [
    { mesh: cable, dir: [0.35, -0.85, -0.6] },
    { mesh: plug, dir: [0.35, -0.85, -0.6] },
    { mesh: plugTip, dir: [0.35, -0.85, -0.6] },
  ]);
  anchor('tail', tailG, [1.24, -0.2, -0.55]);

  /* ── Soft contact shadow ───────────────────── */
  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeShadowTexture(), transparent: true, opacity: 0.5, depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.62;
  shadow.renderOrder = -1;
  group.add(shadow);

  group.userData.shadowMat = shadowMat;
  return { group, parts, anchors, mats, shadowMat };
}
