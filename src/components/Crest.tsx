import type { Team } from "@/lib/types";
import { cn } from "@/lib/utils";

/** "Racing del Sur" → "RS". Ignora artículos y siglas de club. */
function teamInitials(name: string) {
  const words = name.split(/\s+/).filter((w) => w.length > 2 && !/^(del|los|las)$/i.test(w));
  const picked = words.length > 1 ? words.slice(0, 2).map((w) => w[0]) : [(words[0] ?? name).slice(0, 2)];
  return picked.join("").toUpperCase();
}

/** Escudo del equipo. Sin imagen, dibuja un escudo liso con sus iniciales. */
export function Crest({ team, name, className }: { team?: Team | null; name?: string | null; className?: string }) {
  const label = team?.name ?? name ?? "";
  if (team?.crestUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={team.crestUrl} alt="" className={cn("shrink-0 rounded-[18%] object-contain", className)} />
    );
  }
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("shrink-0", className)}>
      <path d="M24 2 44 8v16c0 11.5-8.5 18.5-20 22C12.5 42.5 4 35.5 4 24V8z" className="fill-ink" />
      <text
        x="24"
        y="29.5"
        textAnchor="middle"
        className="fill-pitch-2 font-display font-extrabold"
        style={{ fontSize: 17, letterSpacing: "-0.02em" }}
      >
        {teamInitials(label)}
      </text>
    </svg>
  );
}
