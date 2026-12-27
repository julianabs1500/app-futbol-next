import { Video } from "lucide-react";
import { formatRating, type StatTotals } from "@/lib/utils";

/** Números de la temporada en un solo panel, separados por líneas finas. */
export function StatTiles({ totals }: { totals: StatTotals }) {
  const items = [
    { label: "Goles", value: totals.goals },
    { label: "Asistencias", value: totals.assists },
    { label: "Nota media", value: formatRating(totals.avgRating) },
    { label: "Partidos", value: totals.matches },
    { label: "Minutos", value: totals.minutes.toLocaleString("es-ES") },
    { label: "Tiros a puerta", value: totals.shotsOnTarget },
  ];
  return (
    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-line">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col-reverse justify-end bg-surface px-4 py-3.5">
          <dt className="text-[13px] leading-tight text-muted">{i.label}</dt>
          <dd className="font-display text-4xl font-extrabold leading-tight tracking-tight tabular-nums">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Hueco reservado para los datos de la cámara (Plan Pro). */
export function CameraStatsPlaceholder() {
  return (
    <div className="flex items-start gap-3.5 rounded-2xl border border-line p-4">
      <Video aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
      <div>
        <p className="font-semibold">Kilómetros, mapa de calor y velocidad</p>
        <p className="mt-0.5 text-sm text-muted">Llegan con el Plan Pro, cuando la liga conecte la cámara que graba los partidos.</p>
      </div>
    </div>
  );
}
