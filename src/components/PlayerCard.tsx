import type { ReactNode } from "react";
import { countryName, flagUrl } from "@/lib/countries";
import type { Team, UserProfile } from "@/lib/types";
import { cardTier, cn, overall, RATING_KEYS, DEFAULT_RATINGS, type CardTier } from "@/lib/utils";
import { Crest } from "./Crest";
import { Shirt } from "./Shirt";

const TIER: Record<CardTier, { face: string; edge: string; ink: string; number: string }> = {
  oro: {
    face: "bg-[linear-gradient(155deg,#fbf0c8_0%,#ecd07c_38%,#d9b552_62%,#b98d35_100%)]",
    edge: "bg-[linear-gradient(155deg,#fff8df,#b98d35_45%,#f3dc97_70%,#8a6620)]",
    ink: "text-[#2b2006]",
    number: "fill-[#ecd07c]",
  },
  plata: {
    face: "bg-[linear-gradient(155deg,#f7fafb_0%,#d3dce1_38%,#b9c5cc_62%,#8a99a3_100%)]",
    edge: "bg-[linear-gradient(155deg,#ffffff,#8a99a3_45%,#e6ecef_70%,#67757e)]",
    ink: "text-[#141b20]",
    number: "fill-[#d3dce1]",
  },
  bronce: {
    face: "bg-[linear-gradient(155deg,#f8d8bd_0%,#dfa67a_38%,#cb8a59_62%,#96592f_100%)]",
    edge: "bg-[linear-gradient(155deg,#ffe9d8,#96592f_45%,#eebf9a_70%,#6d3d1d)]",
    ink: "text-[#2a1508]",
    number: "fill-[#dfa67a]",
  },
};

const SIZE = { mini: "w-14", sm: "w-full max-w-52", md: "w-60", lg: "w-[min(19rem,80vw)]" } as const;

/**
 * Marco metálico de la carta. Todo lo de dentro se mide en `cqw` (ancho de la carta),
 * así que el mismo dibujo vale para cualquier tamaño.
 */
export function CardFrame({ tier, size = "md", className, children }: { tier: CardTier; size?: keyof typeof SIZE; className?: string; children: ReactNode }) {
  const t = TIER[tier];
  return (
    <div className={cn("[container-type:inline-size]", SIZE[size], className)}>
      <div className={cn("rounded-[8cqw] p-[1.8cqw] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]", t.edge)}>
        <div className={cn("relative aspect-[5/7] overflow-hidden rounded-[6.4cqw]", t.face, t.ink)}>{children}</div>
      </div>
    </div>
  );
}

/** Carta de jugador con diseño propio (no usa marcas ni diseños de videojuegos). */
export function PlayerCard({ player, team, size = "md" }: { player: UserProfile; team?: Team | null; size?: keyof typeof SIZE }) {
  const ratings = player.ratings ?? DEFAULT_RATINGS;
  const ovr = overall(ratings);
  const tier = cardTier(ovr);
  const surname = player.name.split(" ").slice(-1)[0];
  const mini = size === "mini";

  return (
    <CardFrame tier={tier} size={size}>
      {/* Círculo central y línea de medio campo, grabados en el metal */}
      <svg viewBox="0 0 100 140" aria-hidden className="absolute inset-0 size-full opacity-15" fill="none" stroke="currentColor" strokeWidth="0.8">
        <circle cx="62" cy="44" r="34" />
        <circle cx="62" cy="44" r="52" />
        <path d="M0 44h100" />
      </svg>

      <div className={cn("absolute right-0 top-0", mini ? "inset-x-0 top-[22%] h-[78%]" : "h-[64%] w-[74%]")}>
        {player.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={player.photoUrl}
            alt={mini ? "" : player.name}
            className={cn(
              "size-full object-cover object-[50%_20%]",
              !mini && "[mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_34%),linear-gradient(to_top,transparent,black_22%)]",
            )}
          />
        ) : (
          <Shirt number={player.number} numberClass={cn("font-display", TIER[tier].number)} className="absolute inset-x-0 top-[14%] mx-auto h-[78%] opacity-90" />
        )}
      </div>

      <div className={cn("absolute flex flex-col items-center", mini ? "left-[8cqw] top-[5cqw]" : "left-[7cqw] top-[6cqw] gap-[2.6cqw]")}>
        <p className={cn("font-display font-extrabold leading-[0.85] tracking-tight tabular-nums", mini ? "text-[40cqw]" : "text-[24cqw]")}>{ovr}</p>
        {!mini && (
          <>
            {player.position && <p className="font-display text-[9cqw] font-bold leading-none">{player.position}</p>}
            {player.nationality && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={flagUrl(player.nationality, 80)}
                alt={countryName(player.nationality)}
                className="h-[7.4cqw] w-[11cqw] rounded-[1cqw] object-cover"
              />
            )}
            {team && <Crest team={team} className="size-[12cqw]" />}
          </>
        )}
      </div>

      {!mini && (
        <div className="absolute inset-x-[7cqw] bottom-[5.5cqw]">
          <p
            className={cn(
              "truncate text-center font-display font-extrabold uppercase leading-none tracking-tight",
              surname.length > 9 ? "text-[11.5cqw]" : "text-[14cqw]",
            )}
          >
            {surname}
          </p>
          <div className="mt-[3cqw] grid grid-cols-3 gap-x-[4cqw] gap-y-[1.4cqw] border-t border-current/25 pt-[3cqw]">
            {RATING_KEYS.map(({ key, label }) => (
              <p key={key} className="flex items-baseline justify-center gap-[1.6cqw] leading-none">
                <span className="font-display text-[10cqw] font-extrabold tabular-nums">{ratings[key]}</span>
                <span className="font-display text-[6.6cqw] font-semibold">{label}</span>
              </p>
            ))}
          </div>
        </div>
      )}
    </CardFrame>
  );
}
