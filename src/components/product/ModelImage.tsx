import { useEffect, useState } from 'react';
import { Box, Candy, CircleDot, CupSoda, Cylinder, Droplet, FlaskConical, Layers, Zap, Cookie } from 'lucide-react';
import { getThumbnail } from '@/three/thumbnails';
import type { ModelLabel } from '@/three/models';
import type { ModelKind, ModelSpec } from '@/types';
import { cn } from '@/utils/format';

const FALLBACK: Record<ModelKind, typeof Box> = { stick: Zap, pods: Layers, podkit: Box, bottle: Droplet, chubby: FlaskConical, coil: CircleDot, can: CupSoda, bar: Cookie, pouch: Candy, tube: Cylinder };

/** Renders the product photo if it has one, otherwise a pre-rendered 3D snapshot of its model (with a skeleton while it renders). */
export function ModelImage({ spec, label, alt, className, angle, bg = true }: { spec: ModelSpec; label?: ModelLabel; alt: string; className?: string; angle?: number; bg?: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    if (spec.image) { setSrc(spec.image); return; }
    getThumbnail(spec, label, angle).then((u) => { if (live) setSrc(u); });
    return () => { live = false; };
  }, [JSON.stringify(spec), JSON.stringify(label), angle]); // eslint-disable-line react-hooks/exhaustive-deps

  const Icon = FALLBACK[spec.kind];
  return (
    <div role="img" aria-label={alt} className={cn('relative isolate flex h-full w-full items-center justify-center overflow-hidden', className)}
      style={bg ? { background: `radial-gradient(70% 60% at 50% 40%, ${spec.liquid ?? spec.accent}33 0%, transparent 70%)` } : undefined}>
      {src === null && <div className="h-2/3 w-1/2 animate-pulse rounded-2xl" style={{ background: `${spec.body}22` }} />}
      {src === '' && <Icon className="h-1/2 w-1/2" style={{ color: spec.body }} strokeWidth={1.3} />}
      {src && <img src={src} alt="" draggable={false} onError={() => setSrc('')} className="h-full w-full animate-pop object-contain" />}
    </div>
  );
}
