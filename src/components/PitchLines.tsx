/** Campo entero visto desde arriba, con la hierba segada a franjas. */
export function PitchLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <rect width="300" height="400" className="fill-pitch" />
      {[0, 2, 4, 6, 8].map((i) => (
        <rect key={i} y={i * 40} width="300" height="40" className="fill-pitch-2" />
      ))}
      <g fill="none" strokeWidth="1.5" className="stroke-ink/30">
        <rect x="10" y="10" width="280" height="380" />
        <path d="M10 200h280" />
        <circle cx="150" cy="200" r="42" />
        <rect x="72" y="10" width="156" height="60" />
        <rect x="112" y="10" width="76" height="22" />
        <path d="M122 70a34 34 0 0 0 56 0" />
        <rect x="72" y="330" width="156" height="60" />
        <rect x="112" y="368" width="76" height="22" />
        <path d="M122 330a34 34 0 0 1 56 0" />
      </g>
    </svg>
  );
}
