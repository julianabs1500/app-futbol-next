import type { UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PitchLines } from "./PitchLines";
import { Shirt } from "./Shirt";

/** Dónde se dibuja cada posición, en % del campo (atacando hacia arriba). */
const SPOTS: Record<string, { x: number; y: number; side?: boolean }> = {
  DC: { x: 50, y: 11 },
  EI: { x: 15, y: 23, side: true },
  ED: { x: 85, y: 23, side: true },
  MCO: { x: 50, y: 27 },
  MC: { x: 50, y: 43 },
  MCD: { x: 50, y: 58.5 },
  LI: { x: 13, y: 69, side: true },
  LD: { x: 87, y: 69, side: true },
  DFC: { x: 50, y: 74.5 },
  POR: { x: 50, y: 90 },
};

/** Reparte a los que comparten posición: los del centro a lo ancho, los de banda a lo largo. */
function place(players: UserProfile[]) {
  const byPosition = new Map<string, UserProfile[]>();
  for (const p of players) {
    if (!p.position || !SPOTS[p.position]) continue;
    byPosition.set(p.position, [...(byPosition.get(p.position) ?? []), p]);
  }
  return [...byPosition].flatMap(([position, group]) => {
    const spot = SPOTS[position];
    const step = spot.side ? 15 : Math.min(27, 54 / Math.max(1, group.length - 1));
    return group.map((player, i) => {
      const offset = (i - (group.length - 1) / 2) * step;
      return { player, x: spot.side ? spot.x : spot.x + offset, y: spot.side ? spot.y + offset : spot.y };
    });
  });
}

/** Los confirmados, cada uno en su posición. No es la alineación: es con quién se cuenta. */
export function Lineup({ players, highlightId }: { players: UserProfile[]; highlightId?: string }) {
  const placed = place(players);
  const unplaced = players.filter((p) => !p.position || !SPOTS[p.position]);

  return (
    <div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-2xl">
        <PitchLines className="absolute inset-0 size-full" />
        {placed.length === 0 && (
          <p className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-xl bg-pitch-2 px-4 py-3 text-center text-[15px] font-medium">
            Todavía no hay confirmados con posición.
          </p>
        )}
        <ul>
          {placed.map(({ player, x, y }) => (
            <li
              key={player.id}
              className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-[left,top] duration-500 ease-out-soft"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span className={cn(player.id === highlightId ? "text-accent" : "text-ink")}>
                <Shirt number={player.number} numberClass="font-display fill-pitch-2" className="size-10" />
              </span>
              <span className="mt-0.5 max-w-full truncate rounded bg-pitch-2/85 px-1.5 text-[13px] font-semibold leading-5">
                <span className="sr-only">{player.position}, </span>
                {player.name.split(" ").slice(-1)[0]}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {unplaced.length > 0 && (
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          También {unplaced.length === 1 ? "viene" : "vienen"}, sin posición asignada: {unplaced.map((p) => p.name).join(", ")}.
        </p>
      )}
    </div>
  );
}
