"use client";

import Link from "next/link";
import { collection, limit, orderBy, query } from "firebase/firestore";
import { CalendarDays, Plus, Shield, ShoppingBag, Trophy } from "lucide-react";
import { AttendanceButtons } from "@/components/AttendanceButtons";
import { AttendanceSummary } from "@/components/AttendanceSummary";
import { DateBlock, EventItem } from "@/components/EventItem";
import { MatchPitch } from "@/components/MatchPitch";
import { PlayerCard } from "@/components/PlayerCard";
import { NeedsTeam } from "@/components/RequireRole";
import { buttonClass, Card, EmptyState, ListSkeleton, PageHeader, SectionTitle } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { eventTitle, useTeam, useTeamEvents, useTeamMembers, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection, useNow } from "@/lib/hooks";
import type { Team, TeamEvent, TeamMessage, UserProfile } from "@/lib/types";
import { formatDate, formatTime, overall, phraseOfTheDay, relativeDay, toDate } from "@/lib/utils";

export default function InicioPage() {
  const { profile } = useAuth();
  const { isAdmin, canManageTeam, isPlayer } = useRole();
  const teamId = profile?.teamId;
  const { data: team } = useTeam(teamId);
  const { upcoming, loading } = useTeamEvents(teamId);
  const { players } = useTeamMembers(canManageTeam ? teamId : null);
  const { data: teams } = useTeams();
  const { data: messages } = useCollection<TeamMessage>(
    teamId ? query(collection(db, "teams", teamId, "messages"), orderBy("createdAt", "desc"), limit(10)) : null,
    `msgs-home:${teamId}`,
  );
  const now = useNow();

  if (!profile) return null;

  const firstName = profile.name.split(" ")[0];

  if (isAdmin && !teamId) {
    return (
      <div>
        <PageHeader title={`Hola, ${firstName}`} subtitle="Administración de la liga" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { href: "/admin", label: "Equipos y usuarios", icon: Shield },
            { href: "/calendario", label: "Calendarios", icon: CalendarDays },
            { href: "/torneos", label: "Torneos", icon: Trophy },
            { href: "/mercado", label: "Mercado", icon: ShoppingBag },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-32 flex-col justify-between rounded-2xl bg-surface p-4 transition duration-150 hover:bg-[#162e22] active:scale-[0.98]"
            >
              <Icon aria-hidden className="size-6 text-accent" />
              <span className="text-lg font-bold leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (!teamId) return <NeedsTeam />;

  // Lo primero que toca y, si es un entrenamiento, también el próximo partido.
  const next = upcoming[0];
  const nextMatch = upcoming.find((e) => e.type === "match" && e.status !== "cancelled");
  const featured = [next, nextMatch].filter((e, i, all): e is TeamEvent => !!e && all.indexOf(e) === i);
  const later = upcoming.filter((e) => !featured.includes(e)).slice(0, 3);

  const threeDaysAgo = now - 3 * 86_400_000;
  const motivation = messages.find(
    (m) => m.type === "motivation" && (toDate(m.createdAt)?.getTime() ?? 0) > threeDaysAgo,
  );
  const notices = messages.filter((m) => m.type === "notice").slice(0, 2);
  const rivalOf = (e: TeamEvent) => teams.find((t) => t.id === e.opponentTeamId);

  return (
    <div className="animate-enter">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight">Hola, {firstName}</h1>
          {team && <p className="mt-2 truncate text-[15px] text-muted">{team.name}</p>}
        </div>
        {isPlayer && (
          <Link
            href="/mi-carta"
            aria-label={`Mi carta, ${overall(profile.ratings)} de media`}
            className="rounded-lg transition duration-150 hover:-translate-y-0.5 active:scale-95"
          >
            <PlayerCard player={profile} team={team} size="mini" />
          </Link>
        )}
      </header>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : featured.length ? (
            featured.map((e) => (
              <FeaturedEvent key={e.id} event={e} team={team} opponent={rivalOf(e)} profile={profile} players={isPlayer ? null : players} />
            ))
          ) : (
            <EmptyState
              title="Nada programado"
              text={canManageTeam ? "Crea el próximo partido o entrenamiento." : "Tu entrenador aún no ha publicado el calendario."}
              action={
                canManageTeam && (
                  <Link href="/calendario" className={buttonClass()}>
                    <Plus aria-hidden className="size-4" /> Crear evento
                  </Link>
                )
              }
            />
          )}

          {later.length > 0 && (
            <section className="mt-4">
              <SectionTitle action={<TextLink href="/calendario">Calendario completo</TextLink>}>Después</SectionTitle>
              <div className="flex flex-col gap-2">
                {later.map((e) => (
                  <EventItem key={e.id} event={e} opponent={rivalOf(e)} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-8">
          <section>
            <SectionTitle>Mensaje del día</SectionTitle>
            <figure>
              <blockquote className="font-display text-2xl font-semibold leading-snug text-pretty">
                {motivation?.text ?? phraseOfTheDay()}
              </blockquote>
              {motivation && <figcaption className="mt-2 text-sm text-muted">{motivation.authorName}</figcaption>}
            </figure>
          </section>

          {notices.length > 0 && (
            <section>
              <SectionTitle action={<TextLink href="/mensajes">Ver todos</TextLink>}>Avisos</SectionTitle>
              <ul className="flex flex-col divide-y divide-line rounded-2xl bg-surface px-4">
                {notices.map((m) => (
                  <li key={m.id} className="py-3.5">
                    <p className="text-[15px] leading-normal">{m.text}</p>
                    <p className="mt-1 text-sm text-muted">
                      {m.authorName} · {relativeDay(m.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function TextLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-my-2 py-2 text-[15px] font-semibold text-accent decoration-2 underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

/** Evento destacado con la respuesta a mano: el jugador contesta y el profe ve quién viene. */
function FeaturedEvent({
  event,
  team,
  opponent,
  profile,
  players,
}: {
  event: TeamEvent;
  team?: Team | null;
  opponent?: Team;
  profile: UserProfile;
  /** Plantilla para el resumen del profe. Sin ella se muestran los botones del jugador. */
  players: UserProfile[] | null;
}) {
  const href = `/eventos/${event.id}`;
  const answer = players ? (
    <>
      <AttendanceSummary eventId={event.id} players={players} />
      <Link href={href} className={buttonClass({ variant: "secondary", className: "mt-4 w-full" })}>
        Ver convocatoria
      </Link>
    </>
  ) : (
    <AttendanceButtons event={event} uid={profile.id} />
  );

  if (event.type === "match") {
    return (
      <Card flush>
        <Link href={href} className="block focus-visible:-outline-offset-2">
          <span className="sr-only">Ver el partido: </span>
          <MatchPitch
            event={event}
            team={team}
            opponent={opponent}
            top={
              <>
                <h2>Próximo partido</h2>
                <span>{relativeDay(event.startsAt)}</span>
              </>
            }
          />
        </Link>
        <div className="p-4">
          <p className="mb-4 text-[15px] text-muted">
            <span className="font-semibold text-ink">{formatDate(event.startsAt, { weekday: "long", day: "numeric", month: "long" })}</span>
            <br />
            {event.location}
          </p>
          {answer}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <Link href={href} className="group mb-4 flex items-center gap-3.5 rounded-xl">
        <DateBlock event={event} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <h2 className="truncate text-lg font-bold underline-offset-4 group-hover:underline">{eventTitle(event)}</h2>
            <span className="shrink-0 text-[15px] font-semibold">{relativeDay(event.startsAt)}</span>
          </span>
          <span className="mt-0.5 block text-[15px] text-muted">
            {formatTime(event.startsAt)} · {event.location}
          </span>
        </span>
      </Link>
      {answer}
    </Card>
  );
}
