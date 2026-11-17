import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function makeRenderer(canvas?: HTMLCanvasElement, preserve = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

/** Studio scene: soft room reflections, white key light, violet and cyan rims, contact shadow. */
export function makeScene(renderer: THREE.WebGLRenderer, shadow = true) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(3, 5, 4); scene.add(key);
  const rimA = new THREE.DirectionalLight('#a78bfa', 2.2); rimA.position.set(-4, 2, -3); scene.add(rimA);
  const rimB = new THREE.DirectionalLight('#22d3ee', 1.4); rimB.position.set(4, 1, -4); scene.add(rimB);
  scene.add(new THREE.AmbientLight('#ffffff', 0.25));
  if (shadow) scene.add(contactShadow());
  return scene;
}

function contactShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.5, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.001; m.name = 'shadow';
  return m;
}

/** Centre a model on the floor and aim the camera so it fills the frame. */
export function frame(model: THREE.Object3D, camera: THREE.PerspectiveCamera, fill = 1) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x; model.position.z -= center.z; model.position.y -= box.min.y;
  const radius = Math.max(size.y * 0.62, size.x * 0.62, size.z * 0.5);
  const dist = radius / Math.tan((camera.fov * Math.PI) / 360) / fill;
  const target = new THREE.Vector3(0, size.y / 2, 0);
  camera.position.set(dist * 0.42, size.y / 2 + dist * 0.2, dist * 0.9);
  camera.near = 0.1; camera.far = dist * 10;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return target;
}

export const webglAvailable = (() => {
  let cached: boolean | null = null;
  return () => {
    if (cached !== null) return cached;
    try { if (localStorage.getItem('vw:lite') === '1') return (cached = false); } catch { /* storage unavailable */ }
    try { const c = document.createElement('canvas'); cached = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { cached = false; }
    return cached;
  };
})();
