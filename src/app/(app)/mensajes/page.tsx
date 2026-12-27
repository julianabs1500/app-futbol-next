"use client";

import { useState, type FormEvent } from "react";
import { addDoc, collection, deleteDoc, doc, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { Send, Trash2 } from "lucide-react";
import { NeedsTeam } from "@/components/RequireRole";
import { Button, Card, EmptyState, ErrorText, ListSkeleton, PageHeader, Segmented, Select, Textarea } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { MessageType, TeamMessage } from "@/lib/types";
import { cn, errorMessage, formatDate, formatTime, PHRASES } from "@/lib/utils";

export default function MensajesPage() {
  const { profile } = useAuth();
  const { isAdmin, canManageTeam } = useRole();
  const { data: teams } = useTeams();
  const [adminTeam, setAdminTeam] = useState("");
  const teamId = isAdmin ? adminTeam || profile?.teamId || teams[0]?.id : profile?.teamId;
  const { data, loading } = useCollection<TeamMessage>(
    teamId ? query(collection(db, "teams", teamId, "messages"), orderBy("createdAt", "desc"), limit(50)) : null,
    `messages:${teamId}`,
  );
  const [text, setText] = useState("");
  const [type, setType] = useState<MessageType>("notice");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!profile) return null;
  if (!teamId && !isAdmin) return <NeedsTeam />;

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!teamId || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await addDoc(collection(db, "teams", teamId, "messages"), {
        authorId: profile!.id,
        authorName: profile!.name,
        text: text.trim(),
        type,
        createdAt: serverTimestamp(),
      });
      setText("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Mensajes" subtitle={canManageTeam ? "Avisos y motivación para el equipo" : "Lo que dice tu entrenador"} />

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

      <div className={cn("grid grid-cols-1 items-start gap-8", canManageTeam && "lg:grid-cols-[22rem_minmax(0,1fr)]")}>
        {canManageTeam && (
          <Card className="lg:sticky lg:top-10">
            <form onSubmit={send} className="flex flex-col gap-3">
              <Segmented
                label="Tipo de mensaje"
                className="bg-bg"
                value={type}
                onChange={setType}
                options={[
                  { value: "notice", label: "Aviso" },
                  { value: "motivation", label: "Motivación" },
                ]}
              />
              <Textarea
                aria-label="Mensaje para el equipo"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-32"
                placeholder={
                  type === "notice"
                    ? "Mañana se llega 30 min antes con la equipación blanca."
                    : "Escribe algo que les dé ganas de salir a ganar."
                }
              />
              {type === "motivation" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  onClick={() => setText(PHRASES[Math.floor(Math.random() * PHRASES.length)])}
                >
                  Sugerir una frase
                </Button>
              )}
              <ErrorText>{error}</ErrorText>
              <Button type="submit" loading={busy} disabled={!text.trim()}>
                <Send aria-hidden className="size-4.5" /> Enviar al equipo
              </Button>
              <p className="text-sm leading-normal text-muted">
                {type === "motivation"
                  ? "Sale en el inicio de todos como mensaje del día."
                  : "Quien tenga las notificaciones activadas lo recibe al momento."}
              </p>
            </form>
          </Card>
        )}

        {loading ? (
          <ListSkeleton />
        ) : data.length === 0 ? (
          <EmptyState title="Sin mensajes" text={canManageTeam ? "El primero que envíes aparecerá aquí." : "Cuando tu entrenador escriba lo verás aquí."} />
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-2xl bg-surface">
            {data.map((m) => (
              <li key={m.id} className="flex gap-2 py-4 pr-2 pl-4 sm:pl-5">
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "whitespace-pre-line text-pretty",
                      m.type === "motivation" ? "font-display text-2xl font-semibold leading-snug" : "text-base leading-normal",
                    )}
                  >
                    {m.text}
                  </p>
                  <p className="mt-1.5 text-sm text-muted">
                    {m.authorName} · {formatDate(m.createdAt)}, {formatTime(m.createdAt)}
                  </p>
                </div>
                {canManageTeam && teamId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => confirm("¿Borrar mensaje?") && deleteDoc(doc(db, "teams", teamId, "messages", m.id))}
                    aria-label="Borrar mensaje"
                    className="-my-1.5"
                  >
                    <Trash2 aria-hidden className="size-4.5" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
