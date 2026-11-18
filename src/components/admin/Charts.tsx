import { useEffect, useMemo, useRef, useState } from 'react';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';

/** Single-series chart colour (brand lime step validated for ≥3:1 on the panel surface #141142). */
const SERIES = '#97d41f';
const SURFACE = '#141142';
const GRID = 'rgba(255,255,255,.08)';

const compactMoney = (p: number) => {
  const v = p / 100;
  return v >= 10_000 ? `£${Math.round(v / 1000)}K` : v >= 1000 ? `£${(v / 1000).toFixed(1).replace(/\.0$/, '')}K` : `£${Math.round(v)}`;
};
const niceMax = (v: number) => {
  if (v <= 0) return 100;
  const exp = 10 ** Math.floor(Math.log10(v));
  const n = v / exp;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * exp;
};
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', opts);

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function ViewToggle({ table, onChange }: { table: boolean; onChange: (t: boolean) => void }) {
  return (
    <div role="group" aria-label="Display" className="flex rounded-lg border border-white/15 p-0.5 text-xs font-semibold">
      {[['Chart', false], ['Table', true]].map(([l, v]) => (
        <button key={String(l)} type="button" aria-pressed={table === v} onClick={() => onChange(v as boolean)} className={cn('rounded-md px-2.5 py-1', table === v ? 'bg-white/15 text-fg' : 'text-fg-3 hover:text-fg')}>{l}</button>
      ))}
    </div>
  );
}

/** Daily revenue: 2px line over a 10% wash, crosshair + tooltip on hover/focus, labelled end value. */
export function RevenueChart({ data, table }: { data: { date: string; revenue: number; orders: number }[]; table?: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 240, padL = 48, padR = 56, padT = 16, padB = 28;
  const max = useMemo(() => niceMax(Math.max(...data.map((d) => d.revenue), 0)), [data]);
  if (table) return (
    <div className="max-h-[280px] overflow-y-auto">
      <table className="w-full text-sm"><caption className="sr-only">Revenue by day</caption>
        <thead className="sticky top-0 bg-night-800 text-left text-fg-3"><tr><th className="py-2 font-semibold">Day</th><th className="py-2 text-right font-semibold">Orders</th><th className="py-2 text-right font-semibold">Revenue</th></tr></thead>
        <tbody className="divide-y divide-white/5 tabular-nums">{[...data].reverse().map((d) => <tr key={d.date}><td className="py-1.5">{dayLabel(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td className="py-1.5 text-right">{d.orders}</td><td className="py-1.5 text-right">{formatMoney(d.revenue)}</td></tr>)}</tbody>
      </table>
    </div>
  );
  const iw = width - padL - padR, ih = H - padT - padB;
  const x = (i: number) => padL + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => padT + ih - (v / max) * ih;
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.revenue).toFixed(1)}`).join('');
  const area = `${line}L${x(data.length - 1)},${padT + ih}L${x(0)},${padT + ih}Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const xEvery = Math.ceil(data.length / Math.max(2, Math.floor(iw / 80)));
  const last = data[data.length - 1];
  const h = hover != null ? data[hover] : null;
  const pick = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - padL) / iw) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };
  return (
    <div ref={ref} className="relative">
      <svg width={width} height={H} role="img" aria-label={`Daily revenue over ${data.length} days. Latest day ${last ? formatMoney(last.revenue) : '£0'}.`}
        tabIndex={0} className="block touch-none outline-none focus-visible:ring-2 focus-visible:ring-lime"
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)} onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') setHover((v) => Math.max(0, (v ?? data.length) - 1)); if (e.key === 'ArrowRight') setHover((v) => Math.min(data.length - 1, (v ?? -1) + 1)); if (e.key === 'Escape') setHover(null); }}
        onBlur={() => setHover(null)}>
        {ticks.map((t) => <g key={t}><line x1={padL} x2={width - padR} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} /><text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-3 text-[11px] tabular-nums">{compactMoney(t)}</text></g>)}
        {data.map((d, i) => i % xEvery === 0 && <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="fill-fg-3 text-[11px]">{dayLabel(d.date)}</text>)}
        <path d={area} fill={SERIES} opacity={0.1} />
        <path d={line} fill="none" stroke={SERIES} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {last && <><circle cx={x(data.length - 1)} cy={y(last.revenue)} r={5} fill={SERIES} stroke={SURFACE} strokeWidth={2} /><text x={x(data.length - 1) + 9} y={y(last.revenue)} dy="0.32em" className="fill-fg text-[12px] font-semibold">{compactMoney(last.revenue)}</text></>}
        {h && hover != null && <g pointerEvents="none"><line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + ih} stroke="rgba(255,255,255,.35)" strokeWidth={1} /><circle cx={x(hover)} cy={y(h.revenue)} r={5} fill={SERIES} stroke={SURFACE} strokeWidth={2} /></g>}
      </svg>
      {h && hover != null && (
        <div role="status" className="pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-xl border border-white/15 bg-night-950/95 px-3 py-2 text-sm shadow-card"
          style={{ left: Math.min(Math.max(x(hover) - 70, 0), width - 150) }}>
          <p className="font-semibold">{dayLabel(h.date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <p className="flex justify-between gap-4 text-fg-2"><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded" style={{ background: SERIES }} />Revenue</span><b className="text-fg">{formatMoney(h.revenue)}</b></p>
          <p className="flex justify-between gap-4 text-fg-2"><span>Orders</span><b className="text-fg">{h.orders}</b></p>
        </div>
      )}
    </div>
  );
}

/** Horizontal bars from a shared baseline, ≤24px thick, 4px rounded data end, value at the tip. */
export function BarList({ rows, format = formatMoney, sub, table, label }: { rows: { key: string; label: string; value: number; extra?: string }[]; format?: (v: number) => string; sub?: string; table?: boolean; label: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (table) return (
    <table className="w-full text-sm"><caption className="sr-only">{label}</caption>
      <tbody className="divide-y divide-white/5 tabular-nums">{rows.map((r) => <tr key={r.key}><td className="py-1.5">{r.label}</td>{r.extra && <td className="py-1.5 text-right text-fg-3">{r.extra}</td>}<td className="py-1.5 text-right font-semibold">{format(r.value)}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ul className="space-y-3" aria-label={label}>
      {rows.map((r) => (
        <li key={r.key} className="group" title={`${r.label}: ${format(r.value)}${r.extra ? ` (${r.extra})` : ''}`}>
          <div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate text-fg-2 group-hover:text-fg">{r.label}</span>{r.extra && <span className="shrink-0 text-xs text-fg-3">{r.extra}</span>}</div>
          <div className="flex items-center gap-2">
            <div className="h-3 flex-1">
              {r.value > 0 && <div className="h-full rounded-r-[4px] transition-[width] duration-500 group-hover:brightness-110" style={{ width: `${Math.max(1, (r.value / max) * 100)}%`, background: SERIES }} />}
            </div>
            <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums">{format(r.value)}</span>
          </div>
        </li>
      ))}
      {sub && <li className="text-xs text-fg-3">{sub}</li>}
    </ul>
  );
}
