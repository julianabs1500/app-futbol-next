"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { collection, deleteDoc, doc, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { Check, ChartColumn, ChevronLeft, CircleHelp, Clock, MapPin, Pencil, Play, Trash2, X } from "lucide-react";
import { AttendanceButtons } from "@/components/AttendanceButtons";
import { AttendanceSummary, groupAttendance, useAttendance } from "@/components/AttendanceSummary";
import { EventForm } from "@/components/EventForms";
import { Lineup } from "@/components/Lineup";
import { MatchPitch } from "@/components/MatchPitch";
import { MatchStatsEditor } from "@/components/MatchStatsEditor";
import { Badge, Button, Card, EmptyState, ErrorText, Loading, Modal, SectionTitle, Segmented } from "@/components/ui";
import { canManageTeamId, useAuth, useRole } from "@/lib/auth";
import { eventTitle, useTeamMembers, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection, useDoc, useNow } from "@/lib/hooks";
import type { AttendanceStatus, Highlight, PlayerStat, TeamEvent, UserProfile } from "@/lib/types";
import { cn, errorMessage, formatDateTime, formatRating, relativeDay, toDate } from "@/lib/utils";

const GROUPS = [
  { key: "yes", title: "Vienen", icon: Check, active: "bg-accent text-accent-ink" },
  { key: "maybe", title: "En duda", icon: CircleHelp, active: "bg-warn text-[#2a1f05]" },
  { key: "no", title: "No vienen", icon: X, active: "bg-danger text-[#33090c]" },
  { key: "pending", title: "Sin responder", icon: null, active: "" },
] as const;

export default function EventoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const { isPlayer, isAdmin } = useRole();
  const { data: event, loading } = useDoc<TeamEvent>(doc(db, "events", id), `event:${id}`);
  const { players } = useTeamMembers(event?.teamId);
  const { data: attendance } = useAttendance(id);
  const { data: stats } = useCollection<PlayerStat>(
    query(collection(db, "playerStats"), where("eventId", "==", id)),
    `stats-event:${id}`,
  );
  const { data: highlights } = useCollection<Highlight>(
    event ? query(collection(db, "highlights"), where("teamId", "==", event.teamId), where("eventId", "==", id)) : null,
    `hl-event:${id}:${event?.teamId}`,
  );
  const { data: teams } = useTeams();
  const [modal, setModal] = useState<"edit" | "stats" | null>(null);
  const [view, setView] = useState<"pitch" | "list">("list");
  const [error, setError] = useState("");
  const now = useNow();

  if (loading) return <Loading />;
  if (!event || !profile) return <EmptyState title="Evento no encontrado" />;

  const canManage = isAdmin || canManageTeamId(profile, event.teamId);
  const { groups, byUid } = groupAttendance(players, attendance);
  const isPast = (toDate(event.startsAt)?.getTime() ?? 0) < now;
  const nameOf = (uid: string) => players.find((p) => p.id === uid)?.name ?? "Jugador";

  async function setStatusFor(p: UserProfile, status: AttendanceStatus) {
    try {
      await setDoc(doc(db, "events", id, "attendance", p.id), { status, updatedAt: serverTimestamp(), setBy: profile!.id }, { merge: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function toggleCancel() {
    await updateDoc(doc(db, "events", id), { status: event!.status === "cancelled" ? "scheduled" : "cancelled" });
  }

  async function remove() {
    if (!confirm("¿Borrar este evento? No se puede deshacer.")) return;
    await deleteDoc(doc(db, "events", id));
    router.replace("/calendario");
  }

  const isMatch = event.type === "match";
  const teamOf = (teamId?: string | null) => teams.find((t) => t.id === teamId);

  return (
    <div>
      <Link
        href="/calendario"
        className="-ml-1.5 mb-3 inline-flex h-11 items-center gap-1 rounded-lg pr-2 text-[15px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft aria-hidden className="size-5" /> Calendario
      </Link>

      <Card flush className="mb-8">
        {isMatch ? (
          <>
            <h1 className="sr-only">
              {teamOf(event.teamId)?.name} contra {event.opponent ?? event.title}
            </h1>
            <MatchPitch
              event={event}
              team={teamOf(event.teamId)}
              opponent={teamOf(event.opponentTeamId)}
              top={
                <>
                  <span>{event.status === "cancelled" ? "Cancelado" : event.status === "played" ? "Jugado" : "Partido"}</span>
                  <span>{relativeDay(event.startsAt)}</span>
                </>
              }
            />
          </>
        ) : (
          <div className="flex items-start justify-between gap-3 px-4 pt-5 sm:px-5">
            <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight text-balance">{eventTitle(event)}</h1>
            {event.status === "cancelled" ? (
              <Badge tone="danger">Cancelado</Badge>
            ) : (
              <span className="shrink-0 pt-1 text-[15px] font-semibold">{relativeDay(event.startsAt)}</span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
          <div className="flex flex-col gap-2 text-[15px]">
            <p className="flex items-start gap-2.5">
              <Clock aria-hidden className="mt-0.5 size-4.5 shrink-0 text-muted" />
              <span>
                {formatDateTime(event.startsAt)} <span className="whitespace-nowrap text-muted">({event.durationMin ?? 90} min)</span>
              </span>
            </p>
            <p className="flex items-start gap-2.5">
              <MapPin aria-hidden className="mt-0.5 size-4.5 shrink-0 text-muted" /> {event.location}
            </p>
            {event.notes && <p className="mt-2 whitespace-pre-line border-t border-line pt-3 leading-normal">{event.notes}</p>}
          </div>

          <div className="flex flex-col gap-4">
            {isPlayer && !isPast && (
              <div>
                <p className="mb-2.5 font-semibold">¿Vienes?</p>
                <AttendanceButtons event={event} uid={profile.id} />
              </div>
            )}
            {canManage && (
              <div className="flex flex-wrap gap-2">
                {isMatch && (
                  <Button variant={isPast && event.status !== "played" ? "primary" : "secondary"} onClick={() => setModal("stats")}>
                    <ChartColumn aria-hidden className="size-4.5" /> {event.status === "played" ? "Editar resultado" : "Poner resultado"}
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setModal("edit")}>
                  <Pencil aria-hidden className="size-4" /> Editar
                </Button>
                {!isPast && (
                  <Button variant="secondary" onClick={toggleCancel}>
                    {event.status === "cancelled" ? "Reactivar" : "Cancelar evento"}
                  </Button>
                )}
                <Button variant="danger" size="icon" onClick={remove} aria-label="Borrar evento">
                  <Trash2 aria-hidden className="size-4.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-10">
        {/* Estadísticas del partido */}
        {stats.length > 0 && (
          <section>
            <SectionTitle>Estadísticas del partido</SectionTitle>
            <div className="overflow-x-auto rounded-2xl bg-surface">
              <table className="w-full text-[15px] tabular-nums">
                <thead>
                  <tr className="text-[13px] text-muted">
                    <th className="py-3 pl-4 text-left font-medium">Jugador</th>
                    <th className="px-2 py-3 text-right font-medium">Min</th>
                    <th className="px-2 py-3 text-right font-medium">Gol</th>
                    <th className="px-2 py-3 text-right font-medium">Asis</th>
                    <th className="hidden px-2 py-3 text-right font-medium sm:table-cell">Tiros</th>
                    <th className="py-3 pr-4 pl-2 text-right font-medium">Nota</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stats]
                    .sort((a, b) => b.goals - a.goals || (b.rating ?? 0) - (a.rating ?? 0))
                    .map((s) => (
                      <tr key={s.id} className={cn("border-t border-line", s.uid === profile.id && "bg-accent/8")}>
                        <td className="max-w-0 truncate py-3 pl-4 font-medium [width:99%]">{nameOf(s.uid)}</td>
                        <td className="px-2 py-3 text-right text-muted">{s.minutes}</td>
                        <td className="px-2 py-3 text-right font-bold">{s.goals || ""}</td>
                        <td className="px-2 py-3 text-right">{s.assists || ""}</td>
                        <td className="hidden px-2 py-3 text-right sm:table-cell">{s.shotsOnTarget || ""}</td>
                        <td className="py-3 pr-4 pl-2 text-right font-bold">{formatRating(s.rating)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section>
            <SectionTitle>Jugadas destacadas</SectionTitle>
            <ul className="flex flex-col divide-y divide-line rounded-2xl bg-surface">
              {highlights.map((h) => (
                <li key={h.id}>
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-14 items-center gap-3 px-4 py-2 font-medium underline-offset-4 hover:underline"
                  >
                    <Play aria-hidden className="size-4.5 shrink-0 fill-accent text-accent" /> {h.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Convocatoria */}
        <section>
          <SectionTitle>Convocatoria</SectionTitle>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10">
            <div className="flex flex-col gap-5">
              <AttendanceSummary eventId={id} players={players} />
              {isMatch && (
                <Segmented
                  label="Ver la convocatoria"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "list", label: "Lista" },
                    { value: "pitch", label: "En el campo" },
                  ]}
                />
              )}
              <ErrorText>{error}</ErrorText>
            </div>

            {isMatch && view === "pitch" ? (
              <Lineup players={groups.yes} highlightId={profile.id} />
            ) : (
              <div className="flex flex-col gap-6">
                {GROUPS.map(({ key, title }) =>
                  groups[key].length ? (
                    <div key={key}>
                      <h3 className="mb-2 text-[15px] font-semibold text-muted">
                        {title} <span className="tabular-nums">({groups[key].length})</span>
                      </h3>
                      <ul className="flex flex-col divide-y divide-line rounded-2xl bg-surface">
                        {groups[key].map((p) => {
                          const answer = byUid.get(p.id);
                          return (
                            <li key={p.id} className="flex min-h-14 items-center gap-3 py-1.5 pr-2 pl-3">
                              <span className="w-7 shrink-0 text-center font-display text-xl font-extrabold tabular-nums">{p.number ?? "–"}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{p.name}</span>
                                {answer?.reason && <span className="block truncate text-sm text-muted">{answer.reason}</span>}
                              </span>
                              {canManage ? (
                                <span role="group" aria-label={`Respuesta de ${p.name}`} className="flex shrink-0 gap-1">
                                  {GROUPS.map(({ key: status, title: label, icon: Icon, active }) =>
                                    Icon ? (
                                      <button
                                        key={status}
                                        type="button"
                                        onClick={() => setStatusFor(p, status)}
                                        aria-pressed={answer?.status === status}
                                        aria-label={label}
                                        title={label}
                                        className={cn(
                                          "grid h-11 w-10 place-items-center rounded-lg transition duration-150 active:scale-95",
                                          answer?.status === status ? active : "text-muted hover:bg-surface-2 hover:text-ink",
                                        )}
                                      >
                                        <Icon aria-hidden className="size-4.5" strokeWidth={2.5} />
                                      </button>
                                    ) : null,
                                  )}
                                </span>
                              ) : (
                                p.position && <span className="pr-2 text-sm font-medium text-muted">{p.position}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title="Editar evento">
        <EventForm event={event} onDone={() => setModal(null)} />
      </Modal>
      <Modal open={modal === "stats"} onClose={() => setModal(null)} title="Resultado y estadísticas">
        <MatchStatsEditor
          event={event}
          players={players.filter((p) => p.role === "player")}
          existing={stats}
          presentIds={groups.yes.map((p) => p.id)}
          onDone={() => setModal(null)}
        />
      </Modal>
    </div>
  );
}
