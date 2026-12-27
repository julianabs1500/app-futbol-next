"use client";

import Link from "next/link";
import { useState } from "react";
import { collection, orderBy, query } from "firebase/firestore";
import { ChevronRight, Plus, Trophy } from "lucide-react";
import { TournamentForm } from "@/components/TournamentForm";
import { Button, EmptyState, ListSkeleton, Modal, PageHeader } from "@/components/ui";
import { useAuth, useRole } from "@/lib/auth";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { Tournament } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function TorneosPage() {
  const { profile } = useAuth();
  const { isAdmin } = useRole();
  const { data, loading } = useCollection<Tournament>(
    query(collection(db, "tournaments"), orderBy("createdAt", "desc")),
    "tournaments",
  );
  const [open, setOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="Torneos"
        subtitle="Clasificaciones y resultados de la liga"
        action={
          isAdmin && (
            <Button onClick={() => setOpen(true)}>
              <Plus aria-hidden className="size-5" /> Torneo
            </Button>
          )
        }
      />

      {loading ? (
        <ListSkeleton rows={2} />
      ) : data.length === 0 ? (
        <EmptyState title="No hay torneos" text="El administrador de la liga los publicará aquí." />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {data.map((t) => {
            const mine = profile?.teamId && t.teamIds.includes(profile.teamId);
            return (
              <Link
                key={t.id}
                href={`/torneos/${t.id}`}
                className="group flex items-center gap-4 rounded-2xl bg-surface p-4 transition duration-150 hover:bg-[#162e22] active:scale-[0.99]"
              >
                <Trophy aria-hidden className={cn("size-9 shrink-0", t.status === "finished" ? "text-muted" : "text-gold")} strokeWidth={1.5} />
                <span className="min-w-0 flex-1">
                  <span className="block text-pretty font-display text-2xl font-bold leading-tight">{t.name}</span>
                  <span className="mt-0.5 block text-sm text-muted">
                    {[t.status === "finished" && "Finalizado", t.season, `${t.teamIds.length} equipos`, mine && "juega tu equipo"].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo torneo">
        <TournamentForm onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}
