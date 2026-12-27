"use client";

import { useState, type FormEvent } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useTeams } from "@/lib/data";
import { db } from "@/lib/firebase";
import { errorMessage } from "@/lib/utils";
import { Button, Chip, ErrorText, Field, Input } from "./ui";

export function TournamentForm({ onDone }: { onDone: () => void }) {
  const { data: teams } = useTeams();
  const [name, setName] = useState("");
  const [season, setSeason] = useState("2026/27");
  const [prize, setPrize] = useState("");
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await addDoc(collection(db, "tournaments"), {
        name: name.trim(),
        season: season.trim() || null,
        prize: prize.trim() || null,
        teamIds,
        status: "active",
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
      <Field label="Nombre">
        <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Liga de invierno" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Temporada">
          <Input value={season} onChange={(e) => setSeason(e.target.value)} />
        </Field>
        <Field label="Premio">
          <Input value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Trofeo + cena" />
        </Field>
      </div>
      <fieldset className="text-[15px]">
        <legend className="mb-1.5 font-medium">Equipos ({teamIds.length})</legend>
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => (
            <Chip
              key={t.id}
              selected={teamIds.includes(t.id)}
              onClick={() => setTeamIds((s) => (s.includes(t.id) ? s.filter((x) => x !== t.id) : [...s, t.id]))}
            >
              {t.name}
            </Chip>
          ))}
          {teams.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setTeamIds(teamIds.length === teams.length ? [] : teams.map((t) => t.id))}
            >
              {teamIds.length === teams.length ? "Quitar todos" : "Elegir todos"}
            </Button>
          )}
        </div>
      </fieldset>
      {teamIds.length < 2 && (
        <p className="text-sm text-warn">
          {teams.length < 2
            ? "Necesitas al menos 2 equipos. Créalos en Admin → Equipos."
            : "Selecciona al menos 2 equipos."}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" loading={busy} disabled={teamIds.length < 2}>
        Crear torneo
      </Button>
    </form>
  );
}
