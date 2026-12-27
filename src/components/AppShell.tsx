"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChartColumn,
  Clapperboard,
  Ellipsis,
  House,
  IdCard,
  MessageSquare,
  Shield,
  ShoppingBag,
  Store,
  Trophy,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import * as m from "motion/react-m";
import { useAuth } from "@/lib/auth";
import { useTeam } from "@/lib/data";
import { springs } from "@/lib/motion";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Crest } from "./Crest";
import { PushToast } from "./PushToast";
import { Modal } from "./ui";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  /** Aparece en la barra inferior del móvil. */
  primary?: Role[];
}

export const NAV: NavItem[] = [
  { href: "/inicio", label: "Inicio", icon: House, roles: ["player", "coach", "director", "admin"], primary: ["player", "coach", "director"] },
  { href: "/admin", label: "Admin", icon: Shield, roles: ["admin"], primary: ["admin"] },
  { href: "/admin", label: "Mi equipo", icon: Shield, roles: ["director"], primary: ["director"] },
  { href: "/calendario", label: "Calendario", icon: CalendarDays, roles: ["player", "coach", "director", "admin"], primary: ["player", "coach", "director", "admin"] },
  { href: "/mi-carta", label: "Mi carta", icon: IdCard, roles: ["player"], primary: ["player"] },
  { href: "/plantilla", label: "Plantilla", icon: Users, roles: ["coach", "director", "admin"], primary: ["coach", "director"] },
  { href: "/estadisticas", label: "Estadísticas", icon: ChartColumn, roles: ["player", "coach", "director", "admin"] },
  { href: "/jugadas", label: "Jugadas", icon: Clapperboard, roles: ["player", "coach", "director", "admin"] },
  { href: "/mensajes", label: "Mensajes", icon: MessageSquare, roles: ["player", "coach", "director", "admin"], primary: ["coach"] },
  { href: "/torneos", label: "Torneos", icon: Trophy, roles: ["player", "coach", "director", "admin", "store"], primary: ["player", "admin"] },
  { href: "/mercado", label: "Mercado", icon: ShoppingBag, roles: ["player", "coach", "director", "admin", "store"], primary: ["admin", "store"] },
  { href: "/mercado/mi-tienda", label: "Mi tienda", icon: Store, roles: ["store", "admin"], primary: ["store"] },
  { href: "/perfil", label: "Perfil", icon: User, roles: ["player", "coach", "director", "admin", "store"], primary: ["player", "coach", "director", "admin", "store"] },
];

export function navFor(role: Role) {
  return NAV.filter((n) => n.roles.includes(role));
}

function isActive(pathname: string, href: string) {
  if (href === "/mercado") return pathname === "/mercado";
  return pathname === href || pathname.startsWith(href + "/");
}

/** Huecos de la barra inferior. Si no caben todas las secciones, el último abre el resto. */
const BAR_SLOTS = 5;

function splitNav(items: NavItem[], role: Role) {
  if (items.length <= BAR_SLOTS) return { bar: items, rest: [] };
  const bar = items.filter((n) => n.primary?.includes(role) && n.href !== "/perfil").slice(0, BAR_SLOTS - 1);
  return { bar, rest: items.filter((n) => !bar.includes(n)) };
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile } = useAuth();
  const { data: team } = useTeam(profile?.teamId);
  const [moreOpen, setMoreOpen] = useState(false);
  if (!profile) return <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-10">{children}</main>;

  const items = navFor(profile.role);
  const { bar, rest } = splitNav(items, profile.role);
  const restActive = rest.some((n) => isActive(pathname, n.href));

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <PushToast />
      {/* Barra lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line px-3 py-5 md:flex">
        <Link href="/" className="mb-6 flex items-center gap-3 rounded-xl px-2 py-1">
          <Crest team={team} name={team?.name ?? "Liga"} className="size-10" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-xl font-extrabold">{team?.name ?? "Liga"}</span>
            <span className="block truncate text-sm text-muted">{profile.name}</span>
          </span>
        </Link>
        <nav aria-label="Secciones" className="flex flex-col gap-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
                  active ? "text-ink" : "text-muted hover:bg-surface hover:text-ink",
                )}
              >
                {active && <m.span layoutId="side-nav" transition={springs.snappy} className="absolute inset-0 rounded-xl bg-surface-2" />}
                <Icon aria-hidden className={cn("relative size-5", active && "text-accent")} />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-5xl px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32 md:px-8 md:pt-10 md:pb-16">
        {children}
      </main>

      {/* Barra inferior (móvil) */}
      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex max-w-md px-1">
          {bar.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href + item.label} href={item.href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
                <TabFace icon={item.icon} label={item.label} active={active} />
              </Link>
            );
          })}
          {rest.length > 0 && (
            <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className={tabClass(restActive)}>
              <TabFace icon={Ellipsis} label="Más" active={restActive} />
            </button>
          )}
        </div>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Más secciones">
        <ul className="-mx-2 flex flex-col">
          {rest.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href + item.label}>
                <Link
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className="flex h-14 items-center gap-4 rounded-xl px-2 text-base font-semibold transition-colors hover:bg-surface-2 active:bg-surface-2"
                >
                  <Icon aria-hidden className={cn("size-6", active ? "text-accent" : "text-muted")} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </Modal>
    </div>
  );
}

function tabClass(active: boolean) {
  return cn(
    "flex min-w-0 flex-1 flex-col items-center gap-0.5 pt-2 pb-2 text-xs font-semibold transition-colors active:opacity-70",
    active ? "text-ink" : "text-muted",
  );
}

function TabFace({ icon: Icon, label, active }: { icon: LucideIcon; label: string; active: boolean }) {
  return (
    <>
      <span className="relative grid h-8 w-14 place-items-center">
        {active && <m.span layoutId="tab-bar" transition={springs.snappy} className="absolute inset-0 rounded-full bg-accent" />}
        <Icon aria-hidden className={cn("relative size-5.5", active && "text-accent-ink")} />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </>
  );
}
