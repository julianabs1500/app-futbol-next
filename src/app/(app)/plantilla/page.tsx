"use client";

import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { CountrySelect } from "@/components/CountrySelect";
import { PhotoPicker } from "@/components/PhotoPicker";
import { PlayerCard } from "@/components/PlayerCard";
import { RequireRole } from "@/components/RequireRole";
import { Button, Card, CopyButton, EmptyState, ErrorText, Field, Input, Loading, Modal, PageHeader, Select } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { useTeam, useTeamMembers, useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import type { Ratings, UserProfile } from "@/lib/types";
import { DEFAULT_RATINGS, errorMessage, overall, POSITIONS, RATING_KEYS } from "@/lib/utils";

export default function PlantillaPage() {
  return (
    <RequireRole roles={["coach", "director", "admin"]}>
      <Plantilla />
    </RequireRole>
  );
}

function Plantilla() {
  const { profile } = useAuth();
  const { isAdmin } = useRole();
  const { data: teams } = useTeams();
  const [adminTeam, setAdminTeam] = useState("");
  const teamId = isAdmin ? adminTeam || profile?.teamId || teams[0]?.id : profile?.teamId;
  const { data: team } = useTeam(teamId);
  const { players, loading } = useTeamMembers(teamId);
  const [editing, setEditing] = useState<UserProfile | null>(null);

  if (!teamId) return <EmptyState title="Sin equipo asignado" text="El administrador debe asignarte un equipo." />;

  return (
    <div>
      <PageHeader title="Plantilla" subtitle={`${players.length} jugadores`} />

      {isAdmin && (
        <div className="mb-6 sm:max-w-sm">
          <Select aria-label="Equipo" value={teamId} onChange={(e) => setAdminTeam(e.target.value)}>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {team && (
        <Card className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div>
            <p className="text-[15px] font-semibold">Código para unirse</p>
            <p className="font-display text-4xl font-extrabold leading-tight tracking-[0.12em]">{team.joinCode}</p>
            <p className="text-sm text-muted">Compártelo con tus jugadores para que se registren.</p>
          </div>
          <CopyButton value={team.joinCode} label="Copiar código" />
        </Card>
      )}

      {loading ? (
        <Loading />
      ) : players.length === 0 ? (
        <EmptyState title="Aún no hay jugadores" text="Cuando se registren con el código aparecerán aquí." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {players.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setEditing(p)}
              aria-label={`Editar a ${p.name}`}
              className="flex justify-center rounded-2xl transition-transform duration-200 ease-out-soft hover:-translate-y-1 active:scale-[0.98]"
            >
              <PlayerCard player={p} team={team} size="sm" />
            </button>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.name ?? ""}>
        {editing && <PlayerEditor player={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function PlayerEditor({ player, onDone }: { player: UserProfile; onDone: () => void }) {
  const [number, setNumber] = useState<string>(player.number?.toString() ?? "");
  const [position, setPosition] = useState(player.position ?? "");
  const [ratings, setRatings] = useState<Ratings>(player.ratings ?? DEFAULT_RATINGS);
  const [photoUrl, setPhotoUrl] = useState(player.photoUrl ?? "");
  const [nationality, setNationality] = useState(player.nationality ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "users", player.id), {
        number: number === "" ? null : Number(number),
        position: position || null,
        ratings,
        photoUrl: photoUrl || null,
        nationality: nationality || null,
      });
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Foto del jugador">
        <PhotoPicker uid={player.id} value={photoUrl} onChange={setPhotoUrl} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dorsal">
          <Input type="number" min={1} max={99} value={number} onChange={(e) => setNumber(e.target.value)} />
        </Field>
        <Field label="Posición">
          <Select value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="">—</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Nacionalidad">
        <CountrySelect value={nationality} onChange={setNationality} />
      </Field>
      <div>
        <p className="mb-2 flex items-baseline justify-between">
          <span className="text-[15px] font-medium">Valoraciones</span>
          <span className="text-sm text-muted">
            Media <span className="ml-1 font-display text-3xl font-extrabold tabular-nums text-ink">{overall(ratings)}</span>
          </span>
        </p>
        <div className="flex flex-col">
          {RATING_KEYS.map(({ key, label }) => (
            <label key={key} className="flex h-11 items-center gap-3 text-[15px]">
              <span className="w-10 font-semibold">{label}</span>
              <input
                type="range"
                min={30}
                max={99}
                value={ratings[key]}
                onChange={(e) => setRatings((r) => ({ ...r, [key]: Number(e.target.value) }))}
                className="h-11 min-w-0 flex-1 accent-accent"
              />
              <span className="w-8 text-right font-display text-xl font-extrabold tabular-nums">{ratings[key]}</span>
            </label>
          ))}
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" onClick={save} loading={busy}>
        Guardar
      </Button>
    </div>
  );
}
