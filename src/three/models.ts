import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ModelSpec } from '@/types';

/**
 * Procedural product models. Every product in the catalogue is described by a
 * small ModelSpec (kind + colours) and rendered from these builders, so the
 * store needs no 3D asset files. Units: roughly 1 = 3 cm, models stand on y = 0.
 */

export interface ModelLabel { brand: string; title: string; line: string; warning: boolean }

const plastic = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.18, ...o });
const metal = (color: string, roughness = 0.22) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness });
const glass = (color: string, opacity = 0.42) =>
  new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false });
const liquidMat = (color: string) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.88, roughness: 0.1, clearcoat: 1 });
const glow = (color: string) => new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 2.2 });

const rbox = (w: number, h: number, d: number, r: number, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, r);

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/* -------------------------------- labels -------------------------------- */

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export function labelTexture(spec: ModelSpec, label: ModelLabel, w = 512, h = 640, wrapAround = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = wrapAround ? w * 2 : w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, spec.body);
  g.addColorStop(1, shade(spec.body, -0.35));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, h);
  // splash shapes
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = spec.accent;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(c.width / 2 + Math.sin(i * 2.1) * w * 0.45, h * 0.55 + Math.cos(i * 1.7) * h * 0.18, 18 + (i % 3) * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const cx = c.width / 2;
  const ink = luminance(spec.body) > 0.6 ? '#14112e' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = `800 ${Math.round(w * 0.075)}px "Barlow Condensed", Impact, sans-serif`;
  ctx.fillText(label.brand.toUpperCase(), cx, h * 0.12);
  ctx.font = `900 italic ${Math.round(w * 0.15)}px "Barlow Condensed", Impact, sans-serif`;
  const lines = wrapText(ctx, label.title.toUpperCase(), w * 0.86);
  lines.forEach((l, i) => {
    ctx.lineWidth = w * 0.014;
    ctx.strokeStyle = 'rgba(0,0,0,.25)';
    ctx.strokeText(l, cx, h * 0.3 + i * w * 0.15);
    ctx.fillText(l, cx, h * 0.3 + i * w * 0.15);
  });
  // accent pill with spec line
  ctx.font = `700 ${Math.round(w * 0.058)}px "Barlow Condensed", Impact, sans-serif`;
  const pillW = Math.min(w * 0.86, ctx.measureText(label.line.toUpperCase()).width + w * 0.1);
  const py = label.warning ? h * 0.62 : h * 0.78;
  ctx.fillStyle = spec.accent;
  roundRect(ctx, cx - pillW / 2, py, pillW, w * 0.1, w * 0.05);
  ctx.fill();
  ctx.fillStyle = luminance(spec.accent) > 0.55 ? '#14112e' : '#ffffff';
  ctx.fillText(label.line.toUpperCase(), cx, py + w * 0.072);
  if (label.warning) {
    // UK TPD-style nicotine warning band (~30% of the face)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h * 0.75, c.width, h * 0.25);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = w * 0.012;
    ctx.strokeRect(cx - w * 0.47, h * 0.765, w * 0.94, h * 0.22);
    ctx.fillStyle = '#000';
    ctx.font = `800 ${Math.round(w * 0.05)}px Arial, sans-serif`;
    ['This product contains nicotine', 'which is a highly addictive', 'substance.'].forEach((t, i) => ctx.fillText(t, cx, h * 0.825 + i * w * 0.06));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function luminance(hex: string) {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}
function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

const labelPlane = (tex: THREE.Texture, w: number, h: number) =>
  new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6 }));

/* -------------------------------- builders -------------------------------- */

function readyToVape(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.0, 1.9, 0.62, 0.12), plastic(s.body), 0, 0.95));
  if (label) { const p = labelPlane(labelTexture(s, label, 512, 820), 0.8, 1.28); p.position.set(0, 0.98, 0.312); g.add(p); }
  g.add(mesh(rbox(1.02, 0.1, 0.64, 0.04, 2), plastic(s.accent), 0, 1.9));
  g.add(mesh(rbox(0.96, 0.62, 0.58, 0.12), glass(s.liquid ?? s.accent, 0.38), 0, 2.26));
  g.add(mesh(rbox(0.8, 0.4, 0.42, 0.08, 2), liquidMat(s.liquid ?? s.accent), 0, 2.18));
  g.add(mesh(rbox(0.64, 0.44, 0.38, 0.15), plastic('#15131f', { roughness: 0.45 }), 0, 2.74));
  const led = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24), glow(s.accent), 0, 0.17, 0.312);
  led.rotation.x = Math.PI / 2;
  g.add(led);
  return g;
}

function onePod(s: ModelSpec) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.78, 1.25, 0.46, 0.14), glass(s.liquid ?? s.body, 0.4), 0, 0.64));
  g.add(mesh(rbox(0.64, 0.86, 0.32, 0.08, 2), liquidMat(s.liquid ?? s.body), 0, 0.5));
  g.add(mesh(rbox(0.56, 0.34, 0.3, 0.11), plastic(s.accent, { roughness: 0.4 }), 0, 1.42));
  for (const x of [-0.16, 0.16]) g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), metal('#d4a017', 0.3), x, 0.015, 0));
  return g;
}

function prefilledPods(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  if (label) {
    g.add(mesh(rbox(2.3, 2.2, 0.08, 0.06, 2), plastic(s.body), 0, 1.1, -0.55)); const p = labelPlane(labelTexture(s, label, 640, 600), 2.2, 2.06); p.position.set(0, 1.1, -0.505); g.add(p); }
  const a = onePod(s); a.position.set(-0.48, 0, 0.05); a.rotation.y = 0.28; g.add(a);
  const b = onePod(s); b.position.set(0.5, 0, 0.2); b.rotation.y = -0.22; g.add(b);
  return g;
}

function podKit(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.92, 1.85, 0.44, 0.2, 5), plastic(s.body, { metalness: 0.55, roughness: 0.28 }), 0, 0.925));
  g.add(mesh(rbox(0.62, 0.95, 0.03, 0.06, 2), plastic('#0b0b14', { roughness: 0.08 }), 0, 0.9, 0.215));
  g.add(mesh(rbox(0.4, 0.22, 0.02, 0.04, 2), glow(s.accent), 0, 1.15, 0.235));
  if (label) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d')!; x.fillStyle = '#ffffff'; x.font = '800 44px "Barlow Condensed", Impact, sans-serif'; x.textAlign = 'center'; x.fillText(label.brand.toUpperCase(), 128, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    p.position.set(0, 0.62, 0.234); g.add(p);
  }
  const btn = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24), plastic(s.accent), 0.47, 1.3, 0);
  btn.rotation.z = Math.PI / 2; g.add(btn);
  g.add(mesh(rbox(0.94, 0.06, 0.46, 0.03, 2), plastic(s.accent), 0, 1.87));
  g.add(mesh(rbox(0.86, 0.75, 0.4, 0.14), glass(s.liquid ?? s.accent, 0.36), 0, 2.27));
  g.add(mesh(rbox(0.7, 0.42, 0.28, 0.08, 2), liquidMat(s.liquid ?? s.accent), 0, 2.16));
  g.add(mesh(rbox(0.58, 0.3, 0.3, 0.11), plastic('#15131f', { roughness: 0.45 }), 0, 2.78));
  return g;
}

function bottle(s: ModelSpec, label: ModelLabel | undefined, big: boolean) {
  const g = new THREE.Group();
  const r = big ? 0.64 : 0.42;
  const h = big ? 1.55 : 1.45;
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 64), plastic(big ? '#f8fafc' : s.body, { roughness: 0.25 }), 0, h / 2));
  if (label) {
    const tex = labelTexture(s, label, 512, 560, true);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.006, r + 0.006, h * 0.8, 64, 1, true, Math.PI, Math.PI * 2), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, clearcoat: 0.7 }));
    lab.position.y = h * 0.47;
    g.add(lab);
  }
  const shoulderH = big ? 0.3 : 0.22;
  g.add(mesh(new THREE.CylinderGeometry(r * 0.42, r, shoulderH, 64), plastic(big ? '#f8fafc' : s.body), 0, h + shoulderH / 2));
  if (big) {
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.45, 32), plastic('#f8fafc'), 0, h + shoulderH + 0.22));
    g.add(mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.62, 48), plastic(s.accent), 0, h + shoulderH + 0.28));
  } else {
    const capH = 0.6;
    g.add(mesh(new THREE.CylinderGeometry(0.27, 0.3, capH, 48), plastic('#ffffff', { roughness: 0.5 }), 0, h + shoulderH + capH / 2 - 0.05));
    g.add(mesh(new THREE.TorusGeometry(0.3, 0.025, 12, 48), plastic(s.accent), 0, h + shoulderH - 0.02));
    g.children[g.children.length - 1].rotation.x = Math.PI / 2;
  }
  return g;
}

function coil(s: ModelSpec) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 40), metal(s.body), 0, 0.6));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 32), metal('#64748b', 0.4), 0, 0.07));
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.2, 32), metal(s.body), 0, 1.17));
  for (const y of [0.22, 1.02]) {
    const o = mesh(new THREE.TorusGeometry(0.2, 0.028, 12, 40), plastic('#111111', { roughness: 0.6 }), 0, y);
    o.rotation.x = Math.PI / 2; g.add(o);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const port = mesh(rbox(0.1, 0.3, 0.05, 0.02, 2), plastic(s.liquid ?? '#f5deb3', { roughness: 0.9, clearcoat: 0 }), Math.sin(a) * 0.195, 0.62, Math.cos(a) * 0.195);
    port.rotation.y = a; g.add(port);
  }
  return g;
}

function coilPack(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  if (label) {
    g.add(mesh(rbox(2.0, 1.9, 0.08, 0.06, 2), plastic(s.accent), 0, 0.95, -0.55)); const p = labelPlane(labelTexture({ ...s, body: s.accent, accent: s.body }, label, 600, 570), 1.9, 1.8); p.position.set(0, 0.95, -0.505); g.add(p); }
  [[-0.55, 0, 0.05, 0.2], [0, 0, 0.35, -0.1], [0.55, 0, 0.05, 0.4]].forEach(([x, y, z, ry]) => { const c = coil(s); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); });
  return g;
}

/* ------------------------------ sweets & snacks ------------------------------ */

/** Wraps a label texture all the way round a cylinder of radius r and height h. */
function wrapLabel(s: ModelSpec, label: ModelLabel, r: number, h: number, y: number) {
  const tex = labelTexture(s, label, 512, 600, true);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true, Math.PI, Math.PI * 2), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.28, metalness: 0.15, clearcoat: 0.8 }));
  m.position.y = y;
  return m;
}

function drinkCan(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  const r = 0.62, h = 2.1;
  g.add(mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.8, 0.12, 64), metal('#cbd5e1', 0.3), 0, 0.06));
  g.add(mesh(new THREE.CylinderGeometry(r, r * 0.86, 0.14, 64), plastic(s.body, { metalness: 0.4 }), 0, 0.19));
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 64), plastic(s.body, { metalness: 0.4, roughness: 0.25 }), 0, 0.26 + h / 2));
  if (label) g.add(wrapLabel(s, label, r + 0.006, h * 0.92, 0.26 + h / 2));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.82, r, 0.2, 64), metal('#e2e8f0', 0.25), 0, 0.26 + h + 0.1));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.04, 64), metal('#cbd5e1', 0.35), 0, 0.26 + h + 0.21));
  const tab = mesh(rbox(0.26, 0.02, 0.36, 0.01, 2), metal('#94a3b8', 0.3), 0, 0.26 + h + 0.24, 0.08);
  g.add(tab);
  return g;
}

function chocolateBar(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  const w = 1.25, h = 2.7, d = 0.26;
  g.add(mesh(rbox(w, h, d, 0.08), plastic(s.body, { roughness: 0.35, metalness: 0.25 }), 0, h / 2 + 0.12));
  // crimped foil ends
  for (const y of [0.06, h + 0.18]) {
    for (let i = 0; i < 8; i++) g.add(mesh(rbox(w / 8 - 0.01, 0.14, d * 0.5, 0.02, 1), plastic(s.accent, { metalness: 0.5, roughness: 0.3 }), -w / 2 + w / 16 + (i * w) / 8, y, 0));
  }
  if (label) { const p = labelPlane(labelTexture(s, label, 470, 1000), w * 0.94, h * 0.94); p.position.set(0, h / 2 + 0.12, d / 2 + 0.002); g.add(p); }
  g.rotation.z = 0.12;
  return g;
}

function sweetPouch(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  // A pillowy stand-up pouch: a box squashed thin at the top and wide at the base.
  const geo = rbox(1.7, 2.3, 0.6, 0.28, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), t = (y + 1.15) / 2.3; // 0 at base, 1 at top
    pos.setZ(i, pos.getZ(i) * (1.05 - t * 0.85));
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, plastic(s.body, { roughness: 0.3, clearcoat: 1 }), 0, 1.15));
  g.add(mesh(rbox(1.72, 0.18, 0.08, 0.03, 2), plastic(shade(s.body, -0.15)), 0, 2.32));
  if (label) { const p = labelPlane(labelTexture(s, label, 600, 760), 1.45, 1.84); p.position.set(0, 1.12, 0.215); p.rotation.x = -0.18; g.add(p); }
  return g;
}

function crispTube(s: ModelSpec, label?: ModelLabel) {
  const g = new THREE.Group();
  const r = 0.55, h = 2.7;
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 64), plastic(s.body, { roughness: 0.35 }), 0, h / 2));
  if (label) g.add(wrapLabel(s, label, r + 0.006, h * 0.86, h / 2));
  g.add(mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.22, 64), plastic(s.accent, { roughness: 0.4, clearcoat: 0.3 }), 0, h + 0.09));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.06, 64), metal('#9ca3af', 0.35), 0, 0.03));
  return g;
}

export function buildModel(spec: ModelSpec, label?: ModelLabel): THREE.Group {
  switch (spec.kind) {
    case 'stick': return readyToVape(spec, label);
    case 'pods': return prefilledPods(spec, label);
    case 'podkit': return podKit(spec, label);
    case 'bottle': return bottle(spec, label, false);
    case 'chubby': return bottle(spec, label, true);
    case 'coil': return coilPack(spec, label);
    case 'can': return drinkCan(spec, label);
    case 'bar': return chocolateBar(spec, label);
    case 'pouch': return sweetPouch(spec, label);
    case 'tube': return crispTube(spec, label);
  }
}

/** The hero mascot: a cloud of vapour in sunglasses. */
export function buildMascot(): THREE.Group {
  const g = new THREE.Group();
  const cloud = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#c4b5fd'), clearcoat: 0.3 });
  ([[0, 0, 0, 0.95], [-0.85, -0.2, -0.1, 0.7], [0.85, -0.2, -0.1, 0.72], [-0.45, 0.55, -0.2, 0.62], [0.45, 0.6, -0.2, 0.66], [0, 0.85, -0.35, 0.55], [-1.35, -0.45, -0.3, 0.45], [1.35, -0.45, -0.3, 0.48], [0, -0.55, -0.1, 0.7]] as const)
    .forEach(([x, y, z, r]) => g.add(mesh(new THREE.SphereGeometry(r, 48, 32), cloud, x, y, z)));
  const lens = new THREE.MeshPhysicalMaterial({ color: '#0a0a12', roughness: 0.05, metalness: 0.3, clearcoat: 1, iridescence: 0.6 });
  for (const x of [-0.38, 0.38]) g.add(mesh(rbox(0.6, 0.36, 0.12, 0.13), lens, x, 0.12, 0.9));
  g.add(mesh(rbox(0.24, 0.07, 0.08, 0.03, 2), lens, 0, 0.2, 0.92));
  g.add(mesh(rbox(1.7, 0.07, 0.06, 0.03, 2), lens, 0, 0.27, 0.86));
  const smile = mesh(new THREE.TorusGeometry(0.22, 0.045, 16, 40, Math.PI), plastic('#2b1d5c'), 0, -0.25, 0.93);
  smile.rotation.z = Math.PI; g.add(smile);
  g.add(mesh(new THREE.SphereGeometry(0.09, 24, 16), plastic('#f472b6', { roughness: 0.5 }), 0, -0.4, 0.92));
  for (const x of [-0.62, 0.62]) g.add(mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: '#f9a8d4', transparent: true, opacity: 0.7 }), x, -0.18, 0.78));
  const colors = ['#ec4899', '#8b5cf6', '#22d3ee', '#3b82f6', '#d946ef'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const d = mesh(new THREE.SphereGeometry(0.07 + (i % 4) * 0.035, 20, 14), plastic(colors[i % colors.length], { roughness: 0.1 }), Math.cos(a) * (1.75 + (i % 3) * 0.2), Math.sin(a) * 1.25, -0.4 + (i % 2) * 0.3);
    d.userData.drop = { a, speed: 0.3 + (i % 5) * 0.08, r: 1.75 + (i % 3) * 0.2 };
    g.add(d);
  }
  return g;
}

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    mats.forEach((mat) => {
      const mm = mat as THREE.MeshStandardMaterial;
      mm.map?.dispose();
      mm.dispose();
    });
  });
}
