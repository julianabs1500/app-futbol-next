"use client";

import Link from "next/link";
import type { PlayerStat, TeamEvent } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const MAX_MATCHES = 10;
const PLOT_HEIGHT = 132;

const SERIES = [
  { key: "goals", label: "Goles", cls: "bg-goals" },
  { key: "assists", label: "Asistencias", cls: "bg-assists" },
] as const;

/** Goles y asistencias por partido, apilados. Cada columna abre su partido. */
export function GoalsChart({ stats, events }: { stats: PlayerStat[]; events: TeamEvent[] }) {
  const shown = stats.slice(-MAX_MATCHES);
  const top = Math.max(2, ...shown.map((s) => s.goals + s.assists));
  const step = Math.max(1, Math.ceil(top / 3));
  const max = Math.ceil(top / step) * step;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);

  return (
    <figure className="rounded-2xl bg-surface p-4">
      <figcaption className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2.5 rounded-[3px]", s.cls)} /> {s.label}
          </span>
        ))}
        {stats.length > MAX_MATCHES && <span className="ml-auto text-muted">Últimos {MAX_MATCHES} partidos</span>}
      </figcaption>
      <div className="relative pl-6">
        <div aria-hidden className="absolute inset-x-0 top-0" style={{ height: PLOT_HEIGHT }}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2" style={{ top: `${100 - (t / max) * 100}%` }}>
              <span className="w-4 text-right text-[13px] tabular-nums text-muted">{t}</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          ))}
        </div>
        <ul className="relative flex">
          {shown.map((s, i) => {
            const rival = events.find((e) => e.id === s.eventId)?.opponent;
            const date = formatDate(s.date, { day: "numeric", month: "numeric" });
            return (
              <li key={s.id} className="group relative min-w-0 flex-1">
                <Link
                  href={`/eventos/${s.eventId}`}
                  aria-label={`${rival ? `${rival}, ` : ""}${date}: ${s.goals} goles y ${s.assists} asistencias`}
                  className="flex flex-col items-center rounded-lg"
                >
                  <span className="flex w-6 max-w-[70%] flex-col justify-end gap-0.5" style={{ height: PLOT_HEIGHT }}>
                    {/* La serie de arriba lleva las esquinas redondeadas; la de abajo se apoya en la base. */}
                    {[SERIES[1], SERIES[0]].map(({ key, cls }) =>
                      s[key] ? (
                        <span
                          key={key}
                          className={cn("transition-[filter] group-hover:brightness-115 first:rounded-t", cls)}
                          style={{ height: `${(s[key] / max) * 100}%` }}
                        />
                      ) : null,
                    )}
                  </span>
                  <span className="mt-2 text-[13px] tabular-nums text-muted">{date}</span>
                </Link>
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-48 rounded-lg bg-ink px-3 py-2 text-left text-sm text-bg opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100",
                    i < shown.length / 2 ? "left-0" : "right-0",
                  )}
                >
                  <span className="block font-semibold">{rival ?? date}</span>
                  <span className="block">
                    {s.goals} {s.goals === 1 ? "gol" : "goles"}, {s.assists} {s.assists === 1 ? "asistencia" : "asistencias"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </figure>
  );
}
