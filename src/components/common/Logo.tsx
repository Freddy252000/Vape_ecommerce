import { Link } from 'react-router-dom';
import { cn } from '@/utils/format';

/** Wordmark: italic gradient VAPE over a winged WHOLESALE line, as in the reference design. */
export function Logo({ size = 'sm', tagline }: { size?: 'sm' | 'lg'; tagline?: boolean }) {
  const lg = size === 'lg';
  return (
    <Link to="/" className="inline-flex shrink-0 flex-col items-start leading-none" aria-label="Vape Wholesale home">
      <span className={cn('text-gradient font-display font-black italic tracking-tight drop-shadow-[0_3px_0_rgba(59,7,100,.6)]', lg ? 'text-[60px] min-[380px]:text-[68px] sm:text-[92px]' : 'text-[34px]')} style={{ WebkitTextStroke: lg ? '1.5px rgba(255,255,255,.35)' : '0.6px rgba(255,255,255,.35)' }}>VAPE</span>
      <span className={cn('flex items-center font-display font-bold tracking-[.32em] text-white', lg ? '-mt-1 gap-2 text-[17px] min-[380px]:text-[19px] sm:gap-3 sm:text-[28px]' : '-mt-0.5 gap-1.5 text-[11px]')}>
        <Wing flip={false} lg={lg} />WHOLESALE<Wing flip lg={lg} />
      </span>
      {tagline && <span className="mt-2 font-display text-sm font-bold uppercase tracking-wide text-fg sm:text-base">Bigger orders. Better prices. More profit.</span>}
    </Link>
  );
}
function Wing({ flip, lg }: { flip: boolean; lg: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 28 10" className={cn(lg ? 'h-2.5 w-6 sm:h-3 sm:w-9' : 'h-1.5 w-4', flip && '-scale-x-100')}>
      <path d="M28 2H8M28 5H4M28 8H0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
