"use client";

import { useState } from "react";
import { collection, query, where } from "firebase/firestore";
import { GoalsChart } from "@/components/GoalsChart";
import { NeedsTeam } from "@/components/RequireRole";
import { CameraStatsPlaceholder, StatTiles } from "@/components/StatTiles";
import { Chip, EmptyState, Field, ListSkeleton, PageHeader, SectionTitle, Select } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { useTeamEvents, useTeamMembers, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { PlayerStat } from "@/lib/types";
import { cn, formatRating, sumStats, toDate, type StatTotals } from "@/lib/utils";

type SortKey = keyof Pick<StatTotals, "goals" | "assists" | "shotsOnTarget" | "minutes" | "matches" | "avgRating">;

const COLS: { key: SortKey; label: string; name: string }[] = [
  { key: "goals", label: "Gol", name: "Goles" },
  { key: "assists", label: "Asis", name: "Asistencias" },
  { key: "avgRating", label: "Nota", name: "Nota media" },
  { key: "shotsOnTarget", label: "Tiros", name: "Tiros a puerta" },
  { key: "matches", label: "PJ", name: "Partidos" },
  { key: "minutes", label: "Min", name: "Minutos" },
];

function show(totals: StatTotals, key: SortKey) {
  return key === "avgRating" ? formatRating(totals.avgRating) : totals[key].toLocaleString("es-ES");
}

export default function EstadisticasPage() {
  const { profile } = useAuth();
  const { isAdmin, isPlayer } = useRole();
  const { data: teams } = useTeams();
  const [adminTeam, setAdminTeam] = useState("");
  const teamId = isAdmin ? adminTeam || profile?.teamId || teams[0]?.id : profile?.teamId;
  const { players } = useTeamMembers(teamId);
  const { data: teamStats, loading } = useCollection<PlayerStat>(
    teamId ? query(collection(db, "playerStats"), where("teamId", "==", teamId)) : null,
    `team-stats:${teamId}`,
  );
  const { data: events } = useTeamEvents(isPlayer ? teamId : null);
  const [sort, setSort] = useState<SortKey>("goals");

  if (!profile) return null;
  if (!teamId && !isAdmin) return <NeedsTeam />;

  const mine = teamStats
    .filter((s) => s.uid === profile.id)
    .sort((a, b) => (toDate(a.date)?.getTime() ?? 0) - (toDate(b.date)?.getTime() ?? 0));

  const table = players
    .map((p) => ({ player: p, totals: sumStats(teamStats.filter((s) => s.uid === p.id)) }))
    .sort((a, b) => (b.totals[sort] ?? 0) - (a.totals[sort] ?? 0));

  const best = Math.max(1, ...table.map((r) => r.totals[sort] ?? 0));

  return (
    <div className="flex flex-col gap-10">
      <div className="-mb-4">
        <PageHeader title="Estadísticas" subtitle={isPlayer ? "Tu rendimiento partido a partido" : "Rendimiento del equipo"} />
        {isAdmin && (
          <Field label="Equipo">
            <Select value={teamId ?? ""} onChange={(e) => setAdminTeam(e.target.value)}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : (
        <>
          {isPlayer && (
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-8">
              <section>
                <SectionTitle>Temporada</SectionTitle>
                <StatTiles totals={sumStats(mine)} />
              </section>
              <section>
                <SectionTitle>Goles y asistencias por partido</SectionTitle>
                {mine.length === 0 ? (
                  <EmptyState title="Sin partidos aún" text="Cuando tu entrenador cierre un partido verás aquí tus números." />
                ) : (
                  <GoalsChart stats={mine} events={events} />
                )}
              </section>
            </div>
          )}

          <section>
            <SectionTitle>{isPlayer ? "Ranking del equipo" : "Plantilla"}</SectionTitle>
            {table.length === 0 ? (
              <EmptyState title="Sin jugadores" text="Cuando se registren con el código del equipo aparecerán aquí." />
            ) : (
              <>
                {/* Móvil: un dato cada vez, sin tener que desplazar la tabla. */}
                <div className="md:hidden">
                  <div role="group" aria-label="Ordenar por" className="scroll-row -mx-4 mb-3 flex gap-2 px-4">
                    {COLS.map((c) => (
                      <Chip key={c.key} selected={sort === c.key} onClick={() => setSort(c.key)}>
                        {c.name}
                      </Chip>
                    ))}
                  </div>
                  <ol className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl bg-surface">
                    {table.map(({ player, totals }, i) => (
                      <li key={player.id} className={cn("flex items-center gap-3 px-4 py-3", player.id === profile.id && "bg-accent/8")}>
                        <span className="w-5 shrink-0 text-[15px] font-semibold tabular-nums text-muted">{i + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{player.name}</span>
                          <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-surface-2">
                            <span
                              className="block h-full origin-left rounded-full bg-goals transition-transform duration-300 ease-out-soft"
                              style={{ transform: `scaleX(${(totals[sort] ?? 0) / best})` }}
                            />
                          </span>
                        </span>
                        <span className="w-14 shrink-0 text-right font-display text-2xl font-extrabold tabular-nums">{show(totals, sort)}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="hidden overflow-x-auto rounded-2xl bg-surface md:block">
                  <table className="w-full text-[15px] tabular-nums">
                    <thead>
                      <tr className="text-sm text-muted">
                        <th className="w-12 py-2 pl-4 text-left font-medium">
                          <span className="sr-only">Puesto</span>
                        </th>
                        <th className="py-2 pr-3 text-left font-medium">Jugador</th>
                        {COLS.map((c) => (
                          <th key={c.key} aria-sort={sort === c.key ? "descending" : undefined} className="py-2 pr-2 text-right font-medium last:pr-3">
                            <button
                              type="button"
                              onClick={() => setSort(c.key)}
                              title={`Ordenar por ${c.name.toLowerCase()}`}
                              className={cn("h-10 rounded-lg px-2 transition-colors", sort === c.key ? "font-bold text-ink" : "hover:text-ink")}
                            >
                              {c.label}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.map(({ player, totals }, i) => (
                        <tr key={player.id} className={cn("border-t border-line", player.id === profile.id && "bg-accent/8")}>
                          <td className="py-3 pl-4 font-semibold text-muted">{i + 1}</td>
                          <td className="py-3 pr-3 font-medium">{player.name}</td>
                          {COLS.map((c) => (
                            <td key={c.key} className={cn("py-3 pr-4 text-right last:pr-5", sort === c.key ? "font-bold text-ink" : "text-muted")}>
                              {show(totals, c.key)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <CameraStatsPlaceholder />
        </>
      )}
    </div>
  );
}
