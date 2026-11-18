import { NICOTINE_WARNING } from '@/data/content';
export function WarningBar() {
  return (
    <div className="border-b border-black bg-white text-center text-[11px] font-bold leading-tight text-black sm:text-xs">
      <p className="container-x py-1.5">WARNING: {NICOTINE_WARNING} <span className="hidden font-semibold sm:inline">Not for sale to under-18s. ID checked on delivery.</span></p>
    </div>
  );
}
