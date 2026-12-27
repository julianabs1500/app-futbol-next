"use client";

import { useRef, useState } from "react";
import { collection, doc, query, updateDoc, where } from "firebase/firestore";
import { Share2, Upload } from "lucide-react";
import { FlipCard } from "@/components/FlipCard";
import { CardFrame, PlayerCard } from "@/components/PlayerCard";
import { StatTiles } from "@/components/StatTiles";
import { Button, ListSkeleton, PageHeader, SectionTitle } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useTeam, useTeamEvents } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { PlayerStat, TeamEvent } from "@/lib/types";
import { uploadImage } from "@/lib/upload";
import { cardTier, errorMessage, formatDate, formatRating, overall, sumStats, toDate } from "@/lib/utils";

export default function MiCartaPage() {
  const { profile } = useAuth();
  const { data: team } = useTeam(profile?.teamId);
  const { data: stats, loading } = useCollection<PlayerStat>(
    profile ? query(collection(db, "playerStats"), where("uid", "==", profile.id)) : null,
    `my-stats:${profile?.id}`,
  );
  const { past } = useTeamEvents(profile?.teamId);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  if (!profile) return null;

  async function onPhoto(file?: File) {
    if (!file || !profile) return;
    setBusy(true);
    setMsg("");
    try {
      const url = await uploadImage(`users/${profile.id}/photo.jpg`, file);
      await updateDoc(doc(db, "users", profile.id), { photoUrl: `${url}&v=${Date.now()}` });
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const text = `${profile!.name} · ${overall(profile!.ratings)} de media en ${team?.name ?? "la liga"}`;
    if (navigator.share) await navigator.share({ title: "Mi carta", text }).catch(() => {});
    else {
      await navigator.clipboard.writeText(text);
      setMsg("Copiado al portapapeles");
    }
  }

  const lastMatches = [...stats]
    .sort((a, b) => (toDate(b.date)?.getTime() ?? 0) - (toDate(a.date)?.getTime() ?? 0))
    .slice(0, 5);

  return (
    <div>
      <PageHeader title="Mi carta" subtitle="Tócala para ver tus últimos partidos" />

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col items-center gap-5">
          <FlipCard
            front={<PlayerCard player={profile} team={team} size="lg" />}
            back={
              <CardFrame tier={cardTier(overall(profile.ratings))} size="lg">
                <LastMatches stats={lastMatches} events={past} />
              </CardFrame>
            }
          />
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
            <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={busy}>
              <Upload aria-hidden className="size-4" /> Cambiar foto
            </Button>
            <Button variant="secondary" onClick={share}>
              <Share2 aria-hidden className="size-4" /> Compartir
            </Button>
          </div>
          <p role="status" className="text-sm text-muted empty:hidden">
            {msg}
          </p>
        </div>

        <section>
          <SectionTitle>Temporada</SectionTitle>
          {loading ? <ListSkeleton rows={2} /> : <StatTiles totals={sumStats(stats)} />}
          <p className="mt-4 text-sm leading-normal text-muted">
            Las valoraciones las pone tu entrenador. La foto oficial se hace en la sesión de fotos de la liga.
          </p>
        </section>
      </div>
    </div>
  );
}

/** Reverso de la carta. */
function LastMatches({ stats, events }: { stats: PlayerStat[]; events: TeamEvent[] }) {
  return (
    <div className="flex h-full flex-col p-[8cqw]">
      <p className="font-display text-[11cqw] font-extrabold leading-none tracking-tight">Últimos partidos</p>
      {stats.length === 0 ? (
        <p className="mt-[5cqw] text-[5.4cqw] leading-snug">Cuando tu entrenador cierre un partido, aquí verás tus números.</p>
      ) : (
        <ul className="mt-[4cqw] flex flex-1 flex-col divide-y divide-current/20">
          {stats.map((s) => {
            const event = events.find((e) => e.id === s.eventId);
            const detail = [
              s.goals > 0 && `${s.goals} ${s.goals === 1 ? "gol" : "goles"}`,
              s.assists > 0 && `${s.assists} ${s.assists === 1 ? "asistencia" : "asistencias"}`,
            ].filter(Boolean);
            return (
              <li key={s.id} className="flex min-h-0 flex-1 items-center gap-[3cqw]">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[5.6cqw] font-bold leading-tight">{event?.opponent ?? formatDate(s.date)}</span>
                  <span className="block truncate text-[4.7cqw] font-medium leading-snug">{detail.length ? detail.join(", ") : `${s.minutes} minutos`}</span>
                </span>
                <span className="font-display text-[10cqw] font-extrabold leading-none tabular-nums">
                  <span className="sr-only">Nota </span>
                  {formatRating(s.rating)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
