"use client";

import { useState } from "react";
import { Plus, Repeat } from "lucide-react";
import { EventForm, RecurringTrainingForm } from "@/components/EventForms";
import { EventItem } from "@/components/EventItem";
import { NeedsTeam } from "@/components/RequireRole";
import { Button, EmptyState, Field, ListSkeleton, Modal, PageHeader, Segmented, Select } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { useTeamEvents, useTeams } from "@/lib/data";
import type { TeamEvent } from "@/lib/types";
import { capitalizeFirst, toDate } from "@/lib/utils";

function groupByMonth(events: TeamEvent[]) {
  const groups = new Map<string, TeamEvent[]>();
  for (const e of events) {
    const d = toDate(e.startsAt);
    if (!d) continue;
    const key = capitalizeFirst(d.toLocaleDateString("es-ES", { month: "long", year: "numeric" }));
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.entries()];
}

export default function CalendarioPage() {
  const { profile } = useAuth();
  const { isAdmin, canManageTeam } = useRole();
  const { data: teams } = useTeams();
  const [adminTeam, setAdminTeam] = useState("");
  const teamId = isAdmin ? adminTeam || profile?.teamId || teams[0]?.id : profile?.teamId;
  const { upcoming, past, loading } = useTeamEvents(teamId);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [modal, setModal] = useState<"event" | "recurring" | null>(null);

  if (!teamId && !isAdmin) return <NeedsTeam />;

  const list = tab === "upcoming" ? upcoming : past;

  return (
    <div>
      <PageHeader
        title="Calendario"
        subtitle="Partidos y entrenamientos"
        action={
          canManageTeam && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="icon"
                onClick={() => setModal("recurring")}
                aria-label="Crear entrenamientos recurrentes"
                title="Entrenamientos recurrentes"
              >
                <Repeat aria-hidden className="size-5" />
              </Button>
              <Button onClick={() => setModal("event")}>
                <Plus aria-hidden className="size-5" /> Evento
              </Button>
            </div>
          )
        }
      />

      {isAdmin && (
        <div className="mb-4">
          <Field label="Equipo">
            <Select value={teamId ?? ""} onChange={(e) => setAdminTeam(e.target.value)}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      <Segmented
        label="Eventos"
        className="mb-6 sm:max-w-sm"
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: "Próximos", count: upcoming.length },
          { value: "past", label: "Pasados", count: past.length },
        ]}
      />

      {loading ? (
        <ListSkeleton rows={5} />
      ) : list.length === 0 ? (
        <EmptyState
          title={tab === "upcoming" ? "Nada programado" : "Todavía no hay eventos pasados"}
          text={tab === "upcoming" && canManageTeam ? "Crea el próximo partido o entrenamiento con el botón de arriba." : undefined}
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groupByMonth(list).map(([month, events]) => (
            <section key={month}>
              <h2 className="mb-3 text-lg font-bold tracking-tight">{month}</h2>
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {events.map((e) => (
                  <EventItem key={e.id} event={e} opponent={teams.find((t) => t.id === e.opponentTeamId)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal open={modal === "event"} onClose={() => setModal(null)} title="Nuevo evento">
        <EventForm onDone={() => setModal(null)} />
      </Modal>
      <Modal open={modal === "recurring"} onClose={() => setModal(null)} title="Entrenamientos recurrentes">
        <RecurringTrainingForm onDone={() => setModal(null)} />
      </Modal>
    </div>
  );
}
