"use client";

import { collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { Attendance, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

export function useAttendance(eventId: string) {
  return useCollection<Attendance>(collection(db, "events", eventId, "attendance"), `attendance:${eventId}`);
}

export function groupAttendance(players: UserProfile[], attendance: Attendance[]) {
  const byUid = new Map(attendance.map((a) => [a.id, a]));
  const groups = { yes: [] as UserProfile[], maybe: [] as UserProfile[], no: [] as UserProfile[], pending: [] as UserProfile[] };
  for (const p of players) {
    const s = byUid.get(p.id)?.status;
    if (s === "yes" || s === "maybe" || s === "no") groups[s].push(p);
    else groups.pending.push(p);
  }
  return { groups, byUid };
}

const SUMMARY = [
  { key: "yes", label: "Vienen", bar: "bg-accent" },
  { key: "maybe", label: "Duda", bar: "bg-warn" },
  { key: "no", label: "No", bar: "bg-danger" },
  { key: "pending", label: "Pendientes", bar: "bg-muted/50" },
] as const;

/** Cuántos vienen de un vistazo: la barra es la plantilla entera repartida por respuesta. */
export function AttendanceSummary({ eventId, players }: { eventId: string; players: UserProfile[] }) {
  const { data } = useAttendance(eventId);
  const { groups } = groupAttendance(players, data);
  return (
    <div>
      <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-surface-2">
        {SUMMARY.map(({ key, bar }) =>
          groups[key].length ? (
            <span key={key} className={cn("transition-[flex-grow] duration-300", bar)} style={{ flexGrow: groups[key].length, flexBasis: 0 }} />
          ) : null,
        )}
      </div>
      <dl className="mt-3 grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
        {SUMMARY.map(({ key, label, bar }) => (
          <div key={key} className="flex flex-col-reverse justify-end">
            <dt className="flex items-start gap-1.5 text-[13px] leading-tight text-muted">
              <span aria-hidden className={cn("mt-1 size-2 shrink-0 rounded-full", bar)} />
              {label}
            </dt>
            <dd className="font-display text-3xl font-extrabold leading-tight tabular-nums">{groups[key].length}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
