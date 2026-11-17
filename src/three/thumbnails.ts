import * as THREE from 'three';
import { buildModel, disposeObject, type ModelLabel } from './models';
import { frame, makeRenderer, makeScene, webglAvailable } from './stage';
import type { ModelSpec } from '@/types';

/**
 * One shared off-screen WebGL renderer turns each product model into a PNG
 * snapshot, so a grid of 40 products costs one GPU context instead of 40.
 */
const SIZE = 440;
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const cache = new Map<string, Promise<string>>();
const queue: Array<() => void> = [];
let pumping = false;

function ensure() {
  if (renderer) return true;
  if (!webglAvailable()) return false;
  try {
    renderer = makeRenderer(undefined, true);
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    scene = makeScene(renderer);
    return true;
  } catch { return false; }
}

function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const job = queue.shift();
    if (!job) { pumping = false; return; }
    job();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function thumbnailKey(spec: ModelSpec, label?: ModelLabel, angle = 0) {
  return JSON.stringify([spec, label, angle]);
}

/** Resolves to a data URL, or '' when WebGL is unavailable (callers show a fallback). */
export function getThumbnail(spec: ModelSpec, label?: ModelLabel, angle = -0.45): Promise<string> {
  const key = thumbnailKey(spec, label, angle);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Promise<string>((resolve) => {
    queue.push(() => {
      if (!ensure() || !renderer || !scene) return resolve('');
      const model = buildModel(spec, label);
      model.rotation.y = angle;
      const holder = new THREE.Group();
      holder.add(model);
      scene.add(holder);
      frame(holder, camera, 1.02);
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      scene.remove(holder);
      disposeObject(holder);
      resolve(url);
    });
    pump();
  });
  cache.set(key, p);
  return p;
}
