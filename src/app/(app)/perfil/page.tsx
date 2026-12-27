"use client";

import { useState } from "react";
import { signOut } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Bell, LogOut } from "lucide-react";
import { Crest } from "@/components/Crest";
import { Button, Card, ErrorText, Field, InfoText, Input, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useTeam } from "@/lib/data";
import { auth, db } from "@/lib/firebase";
import { enablePush, sendTestPush } from "@/lib/messaging";
import { ROLE_LABEL } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export default function PerfilPage() {
  const { profile } = useAuth();
  const { data: team } = useTeam(profile?.teamId);
  const [nameDraft, setName] = useState<string | null>(null);
  const name = nameDraft ?? profile?.name ?? "";
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  if (!profile) return null;

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError("");
    setMsg("");
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const saveName = () =>
    run("name", async () => {
      await updateDoc(doc(db, "users", profile.id), { name: name.trim() });
      setMsg("Nombre guardado.");
    });

  const joinTeam = () =>
    run("join", async () => {
      const joinCode = code.trim().toUpperCase();
      const snap = await getDoc(doc(db, "joinCodes", joinCode));
      if (!snap.exists()) throw new Error("Ese código no existe.");
      await updateDoc(doc(db, "users", profile.id), { teamId: snap.data().teamId, joinCode });
      setMsg("¡Ya estás en el equipo!");
    });

  const notifications = () =>
    run("push", async () => {
      const r = await enablePush(profile.id);
      if (!r.ok) throw new Error(r.reason);
      setMsg("Notificaciones activadas en este dispositivo.");
    });

  const testPush = () =>
    run("test", async () => {
      const r = await sendTestPush();
      setMsg(
        r.sent > 0
          ? `Prueba enviada a ${r.sent} de ${r.devices} dispositivo(s). Debería llegarte en unos segundos.`
          : "No se pudo entregar a ningún dispositivo. Vuelve a pulsar Activar en este móvil.",
      );
    });

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div className="-mb-2">
        <PageHeader title="Perfil" subtitle={profile.email} />
      </div>

      <Card className="flex flex-col gap-5">
        <div className="flex items-center gap-3.5">
          <Crest team={team} name={team?.name ?? "Liga"} className="size-12" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{team?.name ?? "Sin equipo"}</p>
            <p className="text-sm text-muted">{ROLE_LABEL[profile.role]}</p>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field label="Nombre">
              <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
          </div>
          <Button
            variant="secondary"
            onClick={saveName}
            loading={busy === "name"}
            disabled={!name.trim() || name === profile.name}
            className="h-[46px]"
          >
            Guardar
          </Button>
        </div>
      </Card>

      {!profile.teamId && (profile.role === "player" || profile.role === "coach") && (
        <Card>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field label="Unirme a un equipo">
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="K7P2QX"
                  autoCapitalize="characters"
                  autoComplete="off"
                  className="uppercase tracking-widest"
                />
              </Field>
            </div>
            <Button onClick={joinTeam} loading={busy === "join"} disabled={!code.trim()} className="h-[46px]">
              Unirme
            </Button>
          </div>
          <p className="mt-2 text-sm text-muted">El código te lo da tu entrenador.</p>
        </Card>
      )}

      <Card>
        <p className="font-semibold">Notificaciones</p>
        <p className="mt-1 text-[15px] leading-normal text-muted">
          Recordatorios de partidos y mensajes del entrenador. En el iPhone, añade antes la app a la pantalla de inicio.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={notifications} loading={busy === "push"}>
            <Bell aria-hidden className="size-4.5" /> Activar
          </Button>
          <Button variant="ghost" onClick={testPush} loading={busy === "test"}>
            Enviar prueba
          </Button>
        </div>
      </Card>

      <ErrorText>{error}</ErrorText>
      <InfoText>{msg}</InfoText>

      <Button variant="danger" onClick={() => signOut(auth)} className="mt-4 self-start">
        <LogOut aria-hidden className="size-4.5" /> Cerrar sesión
      </Button>
    </div>
  );
}
