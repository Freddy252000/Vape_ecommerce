import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw, Move3d } from 'lucide-react';
import { buildModel, disposeObject, type ModelLabel } from '@/three/models';
import { frame, makeRenderer, makeScene, webglAvailable } from '@/three/stage';
import { ModelImage } from './ModelImage';
import type { ModelSpec } from '@/types';

/** Interactive, auto-rotating 3D product view. Drag to rotate, scroll or pinch to zoom. */
/** Products with a photo show the photo; the rest get the interactive 3D model. */
export function ProductViewer3D(props: { spec: ModelSpec; label: ModelLabel; alt: string }) {
  if (props.spec.image) return <div className="h-full w-full rounded-2xl bg-white p-6"><ModelImage spec={props.spec} alt={props.alt} bg={false} /></div>;
  return <Viewer3D {...props} />;
}

function Viewer3D({ spec, label, alt }: { spec: ModelSpec; label: ModelLabel; alt: string }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ controls: OrbitControls; reset: () => void; resume: () => void } | null>(null);
  const [spinning, setSpinning] = useState(true);
  const [ok] = useState(webglAvailable);

  useEffect(() => {
    const el = host.current;
    if (!el || !ok) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = makeRenderer(); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';
    const scene = makeScene(renderer);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const holder = new THREE.Group();
    holder.add(buildModel(spec, label));
    scene.add(holder);
    const target = frame(holder, camera, 0.92);
    const home = camera.position.clone();
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.4;
    controls.minDistance = home.length() * 0.45;
    controls.maxDistance = home.length() * 1.6;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 + 0.05;
    controls.update();
    

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
    let raf = 0;
    // Adaptive: if frames are slow (weak GPU), stop the continuous loop and render only when the user drags.
    const samples: number[] = [];
    let onDemand = false;
    const draw = () => renderer.render(scene, camera);
    const loop = () => {
      if (onDemand) return;
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      controls.update();
      const t0 = performance.now(); draw();
      if (samples.length < 20) {
        samples.push(performance.now() - t0);
        if (samples.length === 20 && samples.slice(5).reduce((a, b) => a + b, 0) / 15 > 45) {
          onDemand = true; controls.autoRotate = false; controls.enableDamping = false; setSpinning(false);
          controls.addEventListener('change', draw);
        }
      }
    };
    loop();
    api.current = {
      controls,
      reset: () => { camera.position.copy(home); controls.target.copy(target); controls.update(); draw(); },
      resume: () => { if (!onDemand) return; onDemand = false; controls.removeEventListener('change', draw); loop(); },
    };
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose();
      disposeObject(holder); renderer.dispose(); renderer.domElement.remove(); api.current = null;
    };
  }, [JSON.stringify(spec), JSON.stringify(label), ok]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!api.current) return; api.current.controls.autoRotate = spinning; if (spinning) api.current.resume(); }, [spinning]);

  return (
    <div className="relative h-full w-full">
      {ok ? <div ref={host} role="img" aria-label={`Interactive 3D model of ${alt}`} className="h-full w-full" /> : <ModelImage spec={spec} label={label} alt={alt} />}
      {ok && (
        <>
          <p className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-night-950/60 px-3 py-1.5 text-xs font-semibold text-fg-2 backdrop-blur"><Move3d size={14} className="text-lime" />Drag to rotate, pinch to zoom</p>
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button type="button" onClick={() => setSpinning((s) => !s)} className="icon-btn h-10 w-10 bg-night-950/60 backdrop-blur" aria-label={spinning ? 'Pause rotation' : 'Resume rotation'}>{spinning ? <Pause size={17} /> : <Play size={17} />}</button>
            <button type="button" onClick={() => api.current?.reset()} className="icon-btn h-10 w-10 bg-night-950/60 backdrop-blur" aria-label="Reset view"><RotateCcw size={17} /></button>
          </div>
        </>
      )}
    </div>
  );
}
