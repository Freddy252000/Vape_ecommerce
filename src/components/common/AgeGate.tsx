import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useSessionStore } from '@/store/sessionStore';
import { Logo } from './Logo';

/** Full-screen 18+ confirmation, shown once per browser. */
export function AgeGate() {
  const ok = useSessionStore((s) => s.ageConfirmed);
  const confirmAge = useSessionStore((s) => s.confirmAge);
  const [under, setUnder] = useState(false);
  if (ok) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-night-950/95 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="age-h">
      <div className="w-full max-w-md animate-pop rounded-3xl border border-grape-400/40 bg-night-800 p-7 text-center shadow-glow">
        <div className="mb-5 flex justify-center"><Logo /></div>
        {under ? (
          <>
            <ShieldAlert size={40} className="mx-auto mb-3 text-amber-300" />
            <h1 id="age-h" className="text-3xl">Sorry, you can’t enter</h1>
            <p className="mt-2 text-fg-2">This site sells nicotine products and is only for people aged 18 and over.</p>
          </>
        ) : (
          <>
            <h1 id="age-h" className="text-4xl leading-none">Are you 18 or over?</h1>
            <p className="mt-3 text-fg-2">This site sells nicotine products. You must be 18 or over to enter, and ID is checked on delivery.</p>
            <div className="mt-6 grid gap-2.5">
              <button autoFocus onClick={confirmAge} className="btn btn-lg btn-lime">Yes, I’m 18 or over</button>
              <button onClick={() => setUnder(true)} className="btn btn-md btn-outline">No, I’m under 18</button>
            </div>
            <p className="mt-5 rounded-lg bg-white p-2 text-xs font-bold text-black">This product contains nicotine which is a highly addictive substance.</p>
          </>
        )}
      </div>
    </div>
  );
}
