import type { ReactNode } from "react";
import type { Team, TeamEvent } from "@/lib/types";
import { cn, formatTime } from "@/lib/utils";
import { Crest } from "./Crest";

/**
 * El partido dibujado sobre el campo: un equipo a cada lado y, en el círculo central,
 * la hora o el resultado.
 */
export function MatchPitch({
  event,
  team,
  opponent,
  top,
  className,
}: {
  event: TeamEvent;
  team?: Team | null;
  opponent?: Team | null;
  top?: ReactNode;
  className?: string;
}) {
  const rival = opponent?.name ?? event.opponent ?? event.title ?? "Rival";
  const cancelled = event.status === "cancelled";
  return (
    <div className={cn("pitch relative isolate overflow-hidden", cancelled && "grayscale", className)}>
      {top && <div className="relative flex items-center justify-between gap-3 px-5 pt-4 text-[15px] font-semibold">{top}</div>}
      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center px-2 pt-5 pb-6 sm:px-10 sm:pt-7 sm:pb-9">
        {/* Líneas de cal */}
        <span aria-hidden className="absolute -inset-y-20 left-1/2 -z-10 w-0.5 -translate-x-1/2 bg-ink/25" />
        <span aria-hidden className="absolute top-1/2 -left-0.5 -z-10 h-28 w-9 -translate-y-1/2 border-2 border-ink/25 sm:h-36 sm:w-16" />
        <span aria-hidden className="absolute top-1/2 -right-0.5 -z-10 h-28 w-9 -translate-y-1/2 border-2 border-ink/25 sm:h-36 sm:w-16" />

        <Side name={team?.name ?? "Tu equipo"} crest={<Crest team={team} className="size-14 sm:size-18" />} />
        <div className="grid size-28 place-items-center rounded-full border-2 border-ink/25 bg-pitch-2 text-center sm:size-32">
          {event.result ? (
            <p className="font-display text-5xl font-extrabold leading-none tracking-tight tabular-nums sm:text-6xl">
              <span className="sr-only">Resultado: </span>
              {event.result.for}–{event.result.against}
            </p>
          ) : (
            <p className={cn("font-display text-4xl font-extrabold leading-none tracking-tight tabular-nums", cancelled && "line-through")}>
              {formatTime(event.startsAt)}
            </p>
          )}
        </div>
        <Side name={rival} crest={<Crest team={opponent} name={rival} className="size-14 sm:size-18" />} />
      </div>
    </div>
  );
}

function Side({ name, crest }: { name: string; crest: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2.5 px-0.5 text-center">
      {crest}
      <p className="line-clamp-2 w-full font-display text-lg font-bold leading-[1.1] text-balance sm:text-xl">{name}</p>
    </div>
  );
}
