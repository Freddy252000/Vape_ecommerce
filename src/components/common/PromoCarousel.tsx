import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ModelImage } from '@/components/product/ModelImage';
import type { ModelSpec } from '@/types';
import { cn } from '@/utils/format';

export interface PromoSlide {
  tag: string;
  title: string;
  /** The words of the title shown in yellow. */
  highlight: string;
  cta: string;
  to: string;
  bg: string;
  models: ModelSpec[];
}

const INTERVAL = 6000;

/** Auto-advancing banner with dots. Pauses on hover/focus and when the user prefers reduced motion. */
export function PromoCarousel({ slides }: { slides: PromoSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useRef(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const touch = useRef<number | null>(null);
  const go = (n: number) => setI((n + slides.length) % slides.length);

  useEffect(() => {
    if (paused || reduced.current || slides.length < 2) return;
    const t = window.setTimeout(() => go(i + 1), INTERVAL);
    return () => window.clearTimeout(t);
  }, [i, paused, slides.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section
      aria-roledescription="carousel" aria-label="Offers"
      className="relative overflow-hidden rounded-3xl shadow-glow"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); touch.current = null; }}
    >
      <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, n) => (
          <div key={s.title} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`} aria-hidden={n !== i}
            className="relative flex w-full shrink-0 flex-col sm:min-h-[300px] sm:flex-row sm:items-center" style={{ background: s.bg }}>
            <div className="relative h-40 sm:order-2 sm:h-[300px] sm:flex-1">
              <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_45%,rgba(255,255,255,.18),transparent_70%)]" />
              <div className="relative mx-auto flex h-full max-w-md items-end justify-center gap-1 px-4 pt-3">
                {s.models.slice(0, 3).map((m, k) => (
                  <div key={k} className={cn('h-full', k === 1 ? 'w-[38%]' : 'w-[30%] pb-2', k === 0 && '-rotate-6', k === 2 && 'rotate-6')}>
                    <ModelImage spec={m} alt="" bg={false} />
                  </div>
                ))}
              </div>
            </div>
            <div className="relative z-10 p-5 pb-12 sm:order-1 sm:flex-1 sm:p-8 sm:pb-8 lg:p-10 lg:pl-16">
              <span className="inline-block -rotate-2 rounded-full bg-amber-300 px-4 py-1.5 font-display text-base font-extrabold uppercase tracking-wide text-night-900 shadow">{s.tag}</span>
              <p className="mt-3 font-display text-[40px] font-black uppercase leading-[.95] sm:text-6xl">
                {s.title.replace(s.highlight, '').trim()} <span className="text-amber-300">{s.highlight}</span>
              </p>
              <Link to={s.to} tabIndex={n === i ? 0 : -1} className="mt-5 inline-flex h-14 items-center rounded-full bg-white px-8 font-display text-xl font-extrabold uppercase tracking-wide text-grape-700 shadow-[0_6px_0_rgba(0,0,0,.25)] transition-transform hover:-translate-y-0.5">{s.cta}</Link>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-4 right-5 flex items-center gap-2 sm:bottom-6 sm:right-8">
            {slides.map((s, n) => (
              <button key={s.title} onClick={() => go(n)} aria-label={`Show slide ${n + 1}: ${s.title}`} aria-current={n === i}
                className={cn('h-3 rounded-full bg-white transition-all', n === i ? 'w-10' : 'w-3 opacity-60 hover:opacity-100')} />
            ))}
          </div>
          <button onClick={() => go(i - 1)} className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-night-950/40 text-white backdrop-blur hover:bg-night-950/70 lg:flex" aria-label="Previous slide"><ChevronLeft size={22} /></button>
          <button onClick={() => go(i + 1)} className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-night-950/40 text-white backdrop-blur hover:bg-night-950/70 lg:flex" aria-label="Next slide"><ChevronRight size={22} /></button>
        </>
      )}
    </section>
  );
}
