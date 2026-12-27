"use client";

import { useState, type FormEvent } from "react";
import { addDoc, collection, deleteDoc, doc, query, serverTimestamp, where } from "firebase/firestore";
import { Play, Plus, Share2, Trash2 } from "lucide-react";
import { NeedsTeam } from "@/components/RequireRole";
import { Badge, Button, Card, Chip, EmptyState, ErrorText, Field, Input, Loading, Modal, PageHeader, Segmented, Select } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { eventTitle, useTeamEvents, useTeamMembers, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { Highlight } from "@/lib/types";
import { errorMessage, formatDate, toDate, youtubeId } from "@/lib/utils";

export default function JugadasPage() {
  const { profile } = useAuth();
  const { isAdmin, canManageTeam } = useRole();
  const { data: teams } = useTeams();
  const [adminTeam, setAdminTeam] = useState("");
  const teamId = isAdmin ? adminTeam || profile?.teamId || teams[0]?.id : profile?.teamId;
  const { data, loading } = useCollection<Highlight>(
    teamId ? query(collection(db, "highlights"), where("teamId", "==", teamId)) : null,
    `highlights:${teamId}`,
  );
  const { players } = useTeamMembers(teamId);
  const [open, setOpen] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);

  if (!profile) return null;
  if (!teamId && !isAdmin) return <NeedsTeam />;

  const list = [...data]
    .filter((h) => !onlyMine || h.playerIds.includes(profile.id))
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  async function share(h: Highlight) {
    if (navigator.share) await navigator.share({ title: h.title, url: h.url }).catch(() => {});
    else await navigator.clipboard.writeText(h.url);
  }

  return (
    <div>
      <PageHeader
        title="Jugadas"
        subtitle="Las mejores acciones de cada partido"
        action={
          canManageTeam && (
            <Button onClick={() => setOpen(true)}>
              <Plus aria-hidden className="size-5" /> Añadir
            </Button>
          )
        }
      />

      {isAdmin && (
        <div className="mb-6 sm:max-w-sm">
          <Select aria-label="Equipo" value={teamId ?? ""} onChange={(e) => setAdminTeam(e.target.value)}>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {profile.role === "player" && (
        <Segmented
          label="Jugadas"
          className="mb-6 sm:max-w-sm"
          value={onlyMine ? "mine" : "all"}
          onChange={(v) => setOnlyMine(v === "mine")}
          options={[
            { value: "all", label: "Todas" },
            { value: "mine", label: "Las mías" },
          ]}
        />
      )}

      {loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState
          title="Aún no hay jugadas"
          text="El entrenador puede añadir enlaces a clips (YouTube, Veo, Drive…). Con la cámara de la fase 2 llegarán solas."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {list.map((h) => {
            const yt = youtubeId(h.url);
            return (
              <Card key={h.id} flush className="flex flex-col">
                {yt ? (
                  <iframe
                    className="aspect-video w-full"
                    src={`https://www.youtube-nocookie.com/embed/${yt}`}
                    title={h.title}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <a
                    href={h.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ver el vídeo: ${h.title}`}
                    className="pitch group relative grid aspect-video place-items-center overflow-hidden focus-visible:-outline-offset-2"
                  >
                    <span aria-hidden className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink/25" />
                    <span aria-hidden className="absolute aspect-square h-1/2 rounded-full border-2 border-ink/25" />
                    <span className="relative grid size-16 place-items-center rounded-full bg-ink text-pitch-2 transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                      <Play aria-hidden className="size-7 translate-x-0.5 fill-current" />
                    </span>
                  </a>
                )}
                <div className="flex flex-1 items-start gap-1 py-3 pr-2 pl-4">
                  <div className="min-w-0 flex-1 py-1">
                    <h2 className="font-semibold leading-snug">{h.title}</h2>
                    <p className="mt-0.5 text-sm text-muted">{formatDate(h.createdAt)}</p>
                    {h.playerIds.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {h.playerIds.map((id) => (
                          <Badge key={id} tone={id === profile.id ? "accent" : "default"}>
                            {players.find((p) => p.id === id)?.name ?? "Jugador"}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => share(h)} aria-label="Compartir">
                    <Share2 aria-hidden className="size-5" />
                  </Button>
                  {canManageTeam && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => confirm("¿Borrar esta jugada?") && deleteDoc(doc(db, "highlights", h.id))}
                      aria-label="Borrar"
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {teamId && (
        <Modal open={open} onClose={() => setOpen(false)} title="Nueva jugada">
          <HighlightForm teamId={teamId} onDone={() => setOpen(false)} />
        </Modal>
      )}
    </div>
  );
}

function HighlightForm({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const { past } = useTeamEvents(teamId);
  const { players } = useTeamMembers(teamId);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [eventId, setEventId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await addDoc(collection(db, "highlights"), {
        teamId,
        eventId: eventId || null,
        title: title.trim(),
        url: url.trim(),
        playerIds: selected,
        createdAt: serverTimestamp(),
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Título">
        <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Golazo de falta de Pablo" />
      </Field>
      <Field label="Enlace al vídeo" hint="YouTube se reproduce dentro de la app; el resto se abre en otra pestaña.">
        <Input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
      </Field>
      <Field label="Partido">
        <Select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">Sin partido</option>
          {past
            .filter((ev) => ev.type === "match")
            .map((ev) => (
              <option key={ev.id} value={ev.id}>
                {formatDate(ev.startsAt)} · {eventTitle(ev)}
              </option>
            ))}
        </Select>
      </Field>
      <fieldset className="text-[15px]">
        <legend className="mb-1.5 font-medium">Jugadores que aparecen</legend>
        <div className="flex flex-wrap gap-2">
          {players.map((p) => (
            <Chip
              key={p.id}
              selected={selected.includes(p.id)}
              onClick={() => setSelected((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}
            >
              {p.name}
            </Chip>
          ))}
        </div>
      </fieldset>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" loading={busy}>
        Publicar jugada
      </Button>
    </form>
  );
}
