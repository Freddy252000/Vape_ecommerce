import type { CardBrand } from '@/utils/cards';
import { cn } from '@/utils/format';

/** Acceptance marks drawn inline (no external images, so they pass the CSP and work offline). */

export type PaymentMark = CardBrand | 'applepay' | 'googlepay';

const NAMES: Record<PaymentMark, string> = {
  applepay: 'Apple Pay', googlepay: 'Google Pay', visa: 'Visa', mastercard: 'Mastercard', maestro: 'Maestro',
  amex: 'American Express', discover: 'Discover', diners: 'Diners Club', unionpay: 'UnionPay', jcb: 'JCB',
};

/** The marks shown in the footer, in display order. */
export const ACCEPTED_MARKS: PaymentMark[] = ['applepay', 'diners', 'discover', 'googlepay', 'maestro', 'mastercard', 'unionpay', 'visa'];
/** Card schemes the card form takes. */
export const ACCEPTED_CARDS: CardBrand[] = ['visa', 'maestro', 'mastercard', 'amex', 'discover', 'diners', 'unionpay', 'jcb'];

const AppleGlyph = ({ x, y, s = 1, fill = '#000' }: { x: number; y: number; s?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <path d="M10.2 4.6c-.6.7-1.5 1.2-2.4 1.1-.1-.9.3-1.9.9-2.5.6-.7 1.6-1.2 2.4-1.2.1 1-.3 1.9-.9 2.6Zm.9 1.4c-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.7-2.7-.7C3.9 6.1 2.6 6.9 1.9 8.1c-1.5 2.5-.4 6.3 1 8.4.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7 1.2 0 1.6.7 2.7.6 1.1 0 1.8-1 2.5-2.1.8-1.1 1.1-2.2 1.1-2.3 0 0-2.2-.8-2.2-3.3 0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6Z" />
  </g>
);

function Mark({ mark }: { mark: PaymentMark }) {
  switch (mark) {
    case 'visa':
      return (<><rect width="64" height="40" rx="5" fill="#1434cb" /><text x="32" y="27" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="17" fill="#fff" letterSpacing="-.5">VISA</text></>);
    case 'mastercard':
      return (<><rect width="64" height="40" rx="5" fill="#1f1f1f" /><circle cx="25.5" cy="20" r="11" fill="#eb001b" /><circle cx="38.5" cy="20" r="11" fill="#f79e1b" /><path d="M32 11.1a11 11 0 0 1 0 17.8 11 11 0 0 1 0-17.8Z" fill="#ff5f00" /></>);
    case 'maestro':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><circle cx="25.5" cy="20" r="11" fill="#eb001b" /><circle cx="38.5" cy="20" r="11" fill="#00a2e5" /><path d="M32 11.1a11 11 0 0 1 0 17.8 11 11 0 0 1 0-17.8Z" fill="#7375cf" /></>);
    case 'amex':
      return (<><rect width="64" height="40" rx="5" fill="#016fd0" /><text x="32" y="25" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="12" fill="#fff">AMEX</text></>);
    case 'discover':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><text x="6" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="9.5" fill="#231f20">DISC</text><circle cx="36.2" cy="18.8" r="4.3" fill="#f58220" /><text x="41" y="22" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="9.5" fill="#231f20">VER</text><path d="M30 40 64 26v9a5 5 0 0 1-5 5Z" fill="#f58220" /></>);
    case 'diners':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><circle cx="32" cy="20" r="12" fill="#0079be" /><circle cx="32" cy="20" r="9" fill="#fff" /><path d="M29.5 13.5a7 7 0 0 0 0 13ZM34.5 13.5v13a7 7 0 0 0 0-13Z" fill="#0079be" /></>);
    case 'unionpay':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><path d="M10 6h14l-6 28H4Z" fill="#e21836" /><path d="M24 6h14l-6 28H18Z" fill="#00447c" /><path d="M38 6h20l-6 28H32Z" fill="#007b84" /><text x="33" y="25" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontStyle="italic" fontSize="10" fill="#fff">UnionPay</text></>);
    case 'jcb':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><rect x="12" y="8" width="13" height="24" rx="4" fill="#0e4c96" /><rect x="25.5" y="8" width="13" height="24" rx="4" fill="#e21836" /><rect x="39" y="8" width="13" height="24" rx="4" fill="#007940" /><text x="32" y="24" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff">JCB</text></>);
    case 'applepay':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><rect x="1" y="1" width="62" height="38" rx="4.5" fill="none" stroke="#000" strokeWidth="1.5" /><AppleGlyph x={11} y={9.5} s={1.05} /><text x="28" y="26" fontFamily="-apple-system, Helvetica, Arial, sans-serif" fontWeight="500" fontSize="15" fill="#000">Pay</text></>);
    case 'googlepay':
      return (<><rect width="64" height="40" rx="5" fill="#fff" /><text x="9" y="26.5" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="17"><tspan fill="#4285f4">G</tspan></text><text x="25" y="26" fontFamily="Arial, sans-serif" fontWeight="500" fontSize="15" fill="#5f6368">Pay</text></>);
  }
}

/** A single payment mark at card proportions (64 × 40). */
export function PaymentIcon({ mark, className }: { mark: PaymentMark; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" role="img" aria-label={NAMES[mark]} className={cn('h-8 w-auto shrink-0 rounded-[5px]', className)}>
      <title>{NAMES[mark]}</title>
      <Mark mark={mark} />
    </svg>
  );
}

/** The row of white tiles shown in the footer. */
export function PaymentIcons({ marks = ACCEPTED_MARKS, className }: { marks?: PaymentMark[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-2.5', className)} aria-label="Payment methods we accept">
      {marks.map((m) => (
        <li key={m} className="flex h-12 w-[72px] items-center justify-center rounded-lg bg-white shadow-sm"><PaymentIcon mark={m} className="h-8" /></li>
      ))}
    </ul>
  );
}

/** Apple Pay / Google Pay express buttons, as wallets brand them: black with the white mark. */
export function WalletButtonContent({ wallet }: { wallet: 'applepay' | 'googlepay' }) {
  return wallet === 'applepay' ? (
    <svg viewBox="0 0 58 24" className="h-6 w-auto" aria-hidden><AppleGlyph x={2} y={1} s={1.05} fill="#fff" /><text x="19" y="18.5" fontFamily="-apple-system, Helvetica, Arial, sans-serif" fontWeight="500" fontSize="19" fill="#fff">Pay</text></svg>
  ) : (
    <svg viewBox="0 0 60 24" className="h-6 w-auto" aria-hidden>
      <text x="1" y="19" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="20"><tspan fill="#4285f4">G</tspan></text>
      <text x="20" y="18.5" fontFamily="Arial, sans-serif" fontWeight="500" fontSize="19" fill="#fff">Pay</text>
    </svg>
  );
}
