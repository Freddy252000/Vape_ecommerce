import { Candy, Clock, Store, Truck } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '@/constants/pricing';
import { useStoreSettings } from '@/store/settingsStore';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';

/** Store promises under the header: four even columns on wide screens, a continuously scrolling one-line ticker on phones and tablets (tap or hover pauses it). */
export function InfoStrip() {
  const { storeName } = useStoreSettings();
  const items = [
    { icon: Store, text: <>{storeName}</> },
    { icon: Truck, text: <>Free UK delivery over {formatMoney(FREE_SHIPPING_THRESHOLD).replace('.00', '')}</> },
    { icon: Clock, text: <>Order by 3 pm for <b className="font-bold text-lime">same-day dispatch</b></> },
    { icon: Candy, text: <><b className="font-bold text-lime">Sweets, snacks &amp; vapes</b> in one basket</> },
  ];
  const row = (hidden = false) => (
    <ul className={cn('flex shrink-0 items-center lg:w-full lg:justify-between', hidden && 'lg:hidden')} aria-hidden={hidden || undefined}>
      {items.map(({ icon: I, text }, i) => (
        <li key={i} className="flex shrink-0 items-center gap-2 whitespace-nowrap px-6 text-sm text-fg-2 lg:px-0">
          <I size={17} className="shrink-0 text-cyan-300" aria-hidden />{text}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden border-b border-white/10 bg-grape-700/25" aria-label="Store information">
      {/* Two copies side by side; sliding by half the width loops seamlessly. */}
      <div className="container-x flex w-max animate-marquee py-2.5 hover:[animation-play-state:paused] active:[animation-play-state:paused] max-lg:px-0 lg:w-auto lg:animate-none">
        {row()}
        {row(true)}
      </div>
    </div>
  );
}
