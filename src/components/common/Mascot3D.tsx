import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildMascot, disposeObject } from '@/three/models';
import { makeRenderer, makeScene, webglAvailable } from '@/three/stage';

/** Floating cloud mascot that leans toward the pointer. Decorative. */
export function Mascot3D({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ok] = useState(webglAvailable);
  useEffect(() => {
    const el = host.current;
    if (!el || !ok) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = makeRenderer(); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(renderer.domElement);
    const scene = makeScene(renderer, false);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0.1, 8.2);
    const m = buildMascot();
    scene.add(m);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('pointermove', onMove);
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    const clock = new THREE.Clock();
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
    // Adaptive quality: on slow devices, freeze after a few frames instead of animating continuously.
    const samples: number[] = [];
    let frozen = false;
    const loop = () => {
      if (frozen) return;
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const t = reduce ? 0 : clock.getElapsedTime();
      m.position.y = Math.sin(t * 1.4) * 0.12;
      m.rotation.y += ((pointer.x * 0.5) - m.rotation.y) * 0.05;
      m.rotation.x += ((pointer.y * 0.25) - m.rotation.x) * 0.05;
      m.children.forEach((c) => {
        const d = c.userData.drop as { a: number; speed: number; r: number } | undefined;
        if (d) { const a = d.a + t * d.speed; c.position.x = Math.cos(a) * d.r; c.position.y = Math.sin(a) * 1.25; }
      });
      const t0 = performance.now();
      renderer.render(scene, camera);
      if (samples.length < 20) { samples.push(performance.now() - t0); if (samples.length === 20 && samples.slice(5).reduce((a, b) => a + b, 0) / 15 > 45) frozen = true; }
      if (reduce) frozen = true;
    };
    loop();
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('pointermove', onMove); disposeObject(m); renderer.dispose(); renderer.domElement.remove(); };
  }, [ok]);
  if (!ok) return <div aria-hidden className={className}><div className="mx-auto mt-6 h-32 w-48 rounded-full bg-white/90 blur-[2px]" /></div>;
  return <div ref={host} aria-hidden className={className} />;
}
