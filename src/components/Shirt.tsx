import type { ReactNode } from "react";

/** Camiseta con el dorsal. El color de la tela es `currentColor`; el del número se pasa aparte. */
export function Shirt({ number, numberClass, className }: { number?: number | null; numberClass?: string; className?: string }): ReactNode {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M35 8c4 6 9 9 15 9s11-3 15-9l22 9c3 1 4 3 5 5l7 21-17 7-4-8v49a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V42l-4 8-17-7 7-21c1-2 2-4 5-5z"
      />
      {number != null && (
        <text x="50" y="72" textAnchor="middle" className={numberClass} style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.03em" }}>
          {number}
        </text>
      )}
    </svg>
  );
}
