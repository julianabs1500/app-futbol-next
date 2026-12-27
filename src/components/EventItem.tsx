import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { eventTitle } from "@/lib/data";
import type { Team, TeamEvent } from "@/lib/types";
import { cn, formatDate, formatTime, toDate } from "@/lib/utils";
import { Crest } from "./Crest";
import { Badge } from "./ui";

/** Día en grande, como en una hoja de calendario. Verde césped si hay partido. */
export function DateBlock({ event, className }: { event: TeamEvent; className?: string }) {
  const isMatch = event.type === "match";
  return (
    <span
      className={cn(
        "flex w-14 shrink-0 flex-col items-center justify-center self-stretch rounded-xl py-1.5",
        isMatch ? "bg-pitch text-ink" : "bg-surface-2 text-ink",
        className,
      )}
    >
      <span className="text-[13px] font-medium leading-tight opacity-85">{formatDate(event.startsAt, { weekday: "short" })}</span>
      <span className="font-display text-[28px] font-extrabold leading-none tabular-nums">{toDate(event.startsAt)?.getDate()}</span>
    </span>
  );
}

const OUTCOME = {
  win: { label: "Victoria", cls: "bg-accent text-accent-ink" },
  draw: { label: "Empate", cls: "bg-surface-2 text-ink" },
  loss: { label: "Derrota", cls: "bg-danger/15 text-danger" },
};

export function ResultChip({ result }: { result: { for: number; against: number } }) {
  const o = OUTCOME[result.for > result.against ? "win" : result.for < result.against ? "loss" : "draw"];
  return (
    <span className={cn("shrink-0 rounded-lg px-2.5 py-1 font-display text-xl font-extrabold leading-none tabular-nums", o.cls)}>
      <span className="sr-only">{o.label}: </span>
      {result.for}–{result.against}
    </span>
  );
}

export function EventItem({ event, opponent }: { event: TeamEvent; opponent?: Team | null }) {
  const isMatch = event.type === "match";
  const cancelled = event.status === "cancelled";
  return (
    <Link
      href={`/eventos/${event.id}`}
      className="group flex items-center gap-3.5 rounded-2xl bg-surface p-2.5 pr-3.5 transition duration-150 hover:bg-[#162e22] active:scale-[0.99]"
    >
      <DateBlock event={event} className={cancelled ? "opacity-50" : undefined} />
      <span className="min-w-0 flex-1 py-1">
        <span className="flex items-center gap-2">
          {isMatch && event.opponent && <Crest team={opponent} name={event.opponent} className="size-5" />}
          <span className={cn("truncate font-semibold", cancelled && "text-muted line-through")}>
            {isMatch && event.opponent ? event.opponent : eventTitle(event)}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted">
          <span className="tabular-nums">{formatTime(event.startsAt)}</span> · {event.location}
        </span>
      </span>
      {cancelled ? (
        <Badge tone="danger">Cancelado</Badge>
      ) : event.result ? (
        <ResultChip result={event.result} />
      ) : (
        <ChevronRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      )}
    </Link>
  );
}
