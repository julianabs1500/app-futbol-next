"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { ChevronLeft, Plus, Trash2, Trophy } from "lucide-react";
import { Crest } from "@/components/Crest";
import { Button, EmptyState, ErrorText, Field, Input, Loading, Modal, PageHeader, SectionTitle, Segmented, Select } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { teamName, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection, useDoc } from "@/lib/hooks";
import { computeStandings, type StandingRow } from "@/lib/standings";
import type { Team, Tournament, TournamentMatch } from "@/lib/types";
import { cn, errorMessage, formatDate, formatTime, toInputDate, toTimestamp } from "@/lib/utils";

const FORM = {
  W: { letter: "V", name: "Victoria", cls: "bg-accent text-accent-ink" },
  D: { letter: "E", name: "Empate", cls: "bg-surface-2 text-ink" },
  L: { letter: "D", name: "Derrota", cls: "bg-danger/20 text-danger" },
};

export default function TorneoPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { isAdmin } = useRole();
  const { data: tournament, loading } = useDoc<Tournament>(doc(db, "tournaments", id), `tournament:${id}`);
  const { data: matches } = useCollection<TournamentMatch>(collection(db, "tournaments", id, "matches"), `t-matches:${id}`);
  const { data: teams } = useTeams();
  const [tab, setTab] = useState<"table" | "matches">("table");
  const [modal, setModal] = useState<"match" | TournamentMatch | null>(null);

  if (loading) return <Loading />;
  if (!tournament) return <EmptyState title="Torneo no encontrado" />;

  const standings = computeStandings(tournament.teamIds, matches);
  const sortedMatches = [...matches].sort((a, b) => a.date.toMillis() - b.date.toMillis());

  async function toggleFinished() {
    await updateDoc(doc(db, "tournaments", id), { status: tournament!.status === "active" ? "finished" : "active" });
  }

  const pending = sortedMatches.filter((m) => !m.played);
  const played = sortedMatches.filter((m) => m.played).reverse();

  return (
    <div>
      <Link
        href="/torneos"
        className="-ml-1.5 mb-3 inline-flex h-11 items-center gap-1 rounded-lg pr-2 text-[15px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-5" /> Torneos
      </Link>
      <PageHeader
        title={tournament.name}
        subtitle={[tournament.season, tournament.prize && `Premio: ${tournament.prize}`].filter(Boolean).join(" · ")}
        action={
          isAdmin && (
            <Button onClick={() => setModal("match")}>
              <Plus aria-hidden className="size-5" /> Partido
            </Button>
          )
        }
      />

      {tournament.status === "finished" && standings[0] && (
        <div className="mb-6 flex items-center gap-4 rounded-2xl bg-[linear-gradient(110deg,#fbf0c8,#e2c062_45%,#b98d35)] p-4 text-[#2b2006]">
          <Crest team={teams.find((t) => t.id === standings[0].teamId)} className="size-14" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">Campeón</p>
            <p className="font-display text-3xl font-extrabold leading-none tracking-tight">{teamName(teams, standings[0].teamId)}</p>
          </div>
          <Trophy aria-hidden className="size-10 shrink-0" strokeWidth={1.5} />
        </div>
      )}

      <Segmented
        label="Vista del torneo"
        className="mb-6 sm:max-w-sm"
        value={tab}
        onChange={setTab}
        options={[
          { value: "table", label: "Clasificación" },
          { value: "matches", label: "Partidos", count: matches.length },
        ]}
      />

      {tab === "table" ? (
        <Standings rows={standings} teams={teams} myTeamId={profile?.teamId} />
      ) : sortedMatches.length === 0 ? (
        <EmptyState title="Sin partidos" text="Cuando se publiquen los cruces aparecerán aquí." />
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
          {[
            { title: "Por jugar", list: pending },
            { title: "Resultados", list: played },
          ].map(({ title, list }) =>
            list.length ? (
              <section key={title}>
                <SectionTitle>{title}</SectionTitle>
                <div className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl bg-surface">
                  {list.map((m) => (
                    <MatchRow key={m.id} match={m} teams={teams} myTeamId={profile?.teamId} onEdit={isAdmin ? () => setModal(m) : undefined} />
                  ))}
                </div>
              </section>
            ) : null,
          )}
        </div>
      )}

      {isAdmin && (
        <div className="mt-8">
          <Button variant="secondary" onClick={toggleFinished}>
            {tournament.status === "active" ? "Marcar como finalizado" : "Reabrir torneo"}
          </Button>
        </div>
      )}

      <Modal open={modal !== null} onClose={() => setModal(null)} title={modal === "match" ? "Nuevo partido" : "Resultado"}>
        {modal !== null && (
          <MatchForm
            tournament={tournament}
            match={modal === "match" ? undefined : modal}
            onDone={() => setModal(null)}
          />
        )}
      </Modal>
    </div>
  );
}

/** En el móvil caben los puntos sin desplazar: ganados, empatados y perdidos se ven con pantalla ancha. */
function Standings({ rows, teams, myTeamId }: { rows: StandingRow[]; teams: Team[]; myTeamId?: string | null }) {
  const wide = "hidden px-2.5 py-3 text-right text-muted lg:table-cell";
  return (
    <div className="overflow-hidden rounded-2xl bg-surface">
      <table className="w-full table-fixed text-[15px] tabular-nums">
        <thead>
          <tr className="text-[13px] text-muted">
            <th className="w-9 py-3 pl-3 text-left font-medium">
              <span className="sr-only">Puesto</span>
            </th>
            <th className="py-3 text-left font-medium">Equipo</th>
            <th className="hidden w-9 px-1.5 py-3 text-right font-medium min-[360px]:table-cell sm:w-12">
              <abbr title="Partidos jugados" className="no-underline">PJ</abbr>
            </th>
            <th className={cn(wide, "w-24 font-medium")}>Ganados</th>
            <th className={cn(wide, "w-24 font-medium")}>Empatados</th>
            <th className={cn(wide, "w-24 font-medium")}>Perdidos</th>
            <th className="w-11 px-1.5 py-3 text-right font-medium">
              <abbr title="Diferencia de goles" className="no-underline">DG</abbr>
            </th>
            <th className="w-17 py-3 pr-3.5 pl-1.5 text-right font-medium">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const mine = r.teamId === myTeamId;
            return (
              <tr key={r.teamId} aria-current={mine || undefined} className={cn("border-t border-line", mine && "bg-accent/8")}>
                <td className={cn("py-3 pl-3 font-semibold", mine ? "text-accent" : "text-muted")}>{i + 1}</td>
                <td className="py-3">
                  <span className="flex items-center gap-2.5">
                    <Crest team={teams.find((t) => t.id === r.teamId)} name={teamName(teams, r.teamId)} className="size-8" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{teamName(teams, r.teamId)}</span>
                      {r.form.length > 0 && (
                        <span className="mt-1 flex gap-1">
                          <span className="sr-only">Últimos partidos: </span>
                          {r.form.map((f, k) => (
                            <span key={k} className={cn("grid size-4.5 place-items-center rounded text-[11px] font-bold leading-none", FORM[f].cls)}>
                              <span aria-hidden>{FORM[f].letter}</span>
                              <span className="sr-only">{FORM[f].name}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </span>
                </td>
                <td className="hidden px-1.5 py-3 text-right text-muted min-[360px]:table-cell">{r.played}</td>
                <td className={wide}>{r.won}</td>
                <td className={wide}>{r.drawn}</td>
                <td className={wide}>{r.lost}</td>
                <td className="px-1.5 py-3 text-right text-muted">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                <td className="py-3 pr-3.5 pl-1.5 text-right font-display text-2xl font-extrabold leading-none">{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MatchRow({
  match,
  teams,
  myTeamId,
  onEdit,
}: {
  match: TournamentMatch;
  teams: Team[];
  myTeamId?: string | null;
  /** Solo el administrador puede abrir el partido para poner el resultado. */
  onEdit?: () => void;
}) {
  const side = (teamId: string, home: boolean) => (
    <span className={cn("flex min-w-0 items-center gap-2.5", home && "flex-row-reverse")}>
      <Crest team={teams.find((t) => t.id === teamId)} name={teamName(teams, teamId)} className="size-7" />
      <span className={cn("line-clamp-2 min-w-0 text-[15px] leading-tight", home && "text-right", teamId === myTeamId ? "font-bold" : "font-medium")}>
        {teamName(teams, teamId)}
      </span>
    </span>
  );
  const content = (
    <>
      {side(match.homeTeamId, true)}
      <span className="flex w-20 flex-col items-center text-center">
        <span className={cn("font-display text-2xl font-extrabold leading-none tabular-nums", !match.played && "text-xl font-bold")}>
          {match.played ? `${match.homeGoals}–${match.awayGoals}` : formatTime(match.date)}
        </span>
        <span className="mt-1 text-[13px] leading-none text-muted">{formatDate(match.date)}</span>
      </span>
      {side(match.awayTeamId, false)}
    </>
  );
  const cls = cn(
    "grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-3",
    (match.homeTeamId === myTeamId || match.awayTeamId === myTeamId) && "bg-accent/8",
  );
  return onEdit ? (
    <button type="button" onClick={onEdit} className={cn(cls, "text-left transition-colors hover:bg-surface-2 focus-visible:-outline-offset-2")}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

function MatchForm({ tournament, match, onDone }: { tournament: Tournament; match?: TournamentMatch; onDone: () => void }) {
  const { data: teams } = useTeams();
  const options = teams.filter((t) => tournament.teamIds.includes(t.id));
  const [home, setHome] = useState(match?.homeTeamId ?? "");
  const [away, setAway] = useState(match?.awayTeamId ?? "");
  const d = match?.date.toDate() ?? new Date();
  const [date, setDate] = useState(toInputDate(d));
  const [time, setTime] = useState(match ? formatTime(match.date) : "18:00");
  const [hg, setHg] = useState<string>(match?.homeGoals?.toString() ?? "");
  const [ag, setAg] = useState<string>(match?.awayGoals?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (home === away) return setError("Elige dos equipos distintos.");
    setBusy(true);
    const played = hg !== "" && ag !== "";
    const data = {
      homeTeamId: home,
      awayTeamId: away,
      date: toTimestamp(date, time),
      homeGoals: played ? Number(hg) : null,
      awayGoals: played ? Number(ag) : null,
      played,
    };
    try {
      if (match) await updateDoc(doc(db, "tournaments", tournament.id, "matches", match.id), data);
      else await addDoc(collection(db, "tournaments", tournament.id, "matches"), data);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!match || !confirm("¿Borrar partido?")) return;
    await deleteDoc(doc(db, "tournaments", tournament.id, "matches", match.id));
    onDone();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-2">
        <Field label="Local">
          <Select required value={home} onChange={(e) => setHome(e.target.value)}>
            <option value="">—</option>
            {options.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Goles">
          <Input type="number" min={0} value={hg} onChange={(e) => setHg(e.target.value)} />
        </Field>
        <Field label="Visitante">
          <Select required value={away} onChange={(e) => setAway(e.target.value)}>
            <option value="">—</option>
            {options.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Goles">
          <Input type="number" min={0} value={ag} onChange={(e) => setAg(e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Hora">
          <Input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <p className="text-sm text-muted">Deja los goles vacíos si el partido aún no se ha jugado.</p>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" loading={busy}>
        Guardar
      </Button>
      {match && (
        <Button type="button" variant="danger" onClick={remove}>
          <Trash2 className="size-4" /> Borrar partido
        </Button>
      )}
    </form>
  );
}
