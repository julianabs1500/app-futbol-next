"use client";

import { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Check, CircleHelp, X } from "lucide-react";
import { db } from "@/lib/firebase";
import { useDoc, useNow } from "@/lib/hooks";
import type { Attendance, AttendanceStatus, TeamEvent } from "@/lib/types";
import { cn, errorMessage, toDate } from "@/lib/utils";

const OPTIONS: { status: AttendanceStatus; label: string; icon: typeof Check; active: string }[] = [
  { status: "yes", label: "Voy", icon: Check, active: "bg-accent text-accent-ink" },
  { status: "maybe", label: "Duda", icon: CircleHelp, active: "bg-warn text-[#2a1f05]" },
  { status: "no", label: "No voy", icon: X, active: "bg-danger text-[#33090c]" },
];

/** Confirmación de asistencia con un toque. */
export function AttendanceButtons({ event, uid }: { event: TeamEvent; uid: string }) {
  const { data: mine } = useDoc<Attendance>(doc(db, "events", event.id, "attendance", uid), `att:${event.id}:${uid}`);
  const [busy, setBusy] = useState<AttendanceStatus | null>(null);
  const [error, setError] = useState("");
  const now = useNow();

  const started = (toDate(event.startsAt)?.getTime() ?? 0) <= now;
  const cancelled = event.status === "cancelled";

  async function choose(status: AttendanceStatus) {
    setBusy(status);
    setError("");
    navigator.vibrate?.(10);
    try {
      await setDoc(doc(db, "events", event.id, "attendance", uid), { status, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  if (cancelled) return <p className="text-[15px] font-medium text-danger">Evento cancelado</p>;

  return (
    <div>
      <div role="group" aria-label="Tu asistencia" className="grid grid-cols-3 gap-2">
        {OPTIONS.map(({ status, label, icon: Icon, active }) => {
          const selected = mine?.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={selected}
              disabled={started || busy !== null}
              onClick={() => choose(status)}
              className={cn(
                "flex h-12 items-center justify-center gap-1.5 rounded-xl text-base font-semibold transition duration-150 active:scale-[0.96]",
                selected ? active : "bg-surface-2 text-ink not-disabled:hover:bg-[#234234]",
                started && !selected && "opacity-45",
              )}
            >
              <Icon aria-hidden className="size-4.5" strokeWidth={2.5} />
              {label}
            </button>
          );
        })}
      </div>
      {started && <p className="mt-2 text-sm text-muted">El evento ya ha empezado: no se puede cambiar.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
