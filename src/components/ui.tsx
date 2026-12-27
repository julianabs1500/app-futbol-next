"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Check, ChevronDown, Copy, X } from "lucide-react";
import { AnimatePresence, useDragControls } from "motion/react";
import * as m from "motion/react-m";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: Pick<ButtonProps, "variant" | "size" | "className"> = {}) {
  return cn(
    "inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
    size === "sm" && "h-10 px-3.5 text-sm",
    size === "md" && "h-11 px-4 text-[15px]",
    size === "lg" && "h-13 px-5 text-base",
    size === "icon" && "size-11",
    variant === "primary" && "bg-accent text-accent-ink not-disabled:hover:bg-[#d6fa58]",
    variant === "secondary" && "bg-surface-2 text-ink not-disabled:hover:bg-[#234234]",
    variant === "ghost" && "text-muted not-disabled:hover:bg-surface-2 not-disabled:hover:text-ink",
    variant === "danger" && "bg-danger/12 text-danger not-disabled:hover:bg-danger/20",
    className,
  );
}

export function Button({ variant, size, loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass({ variant, size, className })}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

/** Copia un texto y lo confirma en el propio botón. */
export function CopyButton({ value, label = "Copiar", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className={className}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
      }}
    >
      {copied ? <Check className="size-4 text-accent" /> : <Copy className="size-4" />}
      <span aria-live="polite">{copied ? "Copiado" : label}</span>
    </Button>
  );
}

/** `flush`: sin relleno, para que un vídeo, una foto o el campo lleguen al borde. */
export function Card({ className, flush, children }: { className?: string; flush?: boolean; children: ReactNode }) {
  return <div className={cn("rounded-2xl bg-surface", flush ? "overflow-hidden" : "p-4", className)}>{children}</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[15px]">
      <span className="font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="text-[13px] leading-snug text-muted">{hint}</span>}
    </label>
  );
}

/* 16px de texto: por debajo, el iPhone amplía la pantalla al tocar el campo. */
const inputBase =
  "w-full min-w-0 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-ink outline-none transition-colors placeholder:text-muted/70 hover:border-muted/60 focus:border-accent focus-visible:outline-none";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputBase, className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputBase, "min-h-24", className)} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block", className)}>
      <select {...props} className={cn(inputBase, "appearance-none truncate pr-10")}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </span>
  );
}

/** Selector de dos o más vistas con un indicador que se desliza. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-xl bg-surface p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative h-10 flex-1 whitespace-nowrap rounded-lg px-3 text-[15px] font-semibold transition-colors",
              active ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {active && <m.span layoutId={id} transition={springs.snappy} className="absolute inset-0 rounded-lg bg-surface-2" />}
            <span className="relative">
              {o.label}
              {o.count != null && <span className="ml-1.5 font-medium tabular-nums text-muted">{o.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Opción que se marca y desmarca (jugadores de una jugada, equipos de un torneo, tiendas). */
export function Chip({ selected, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={cn(
        "h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition duration-150 active:scale-[0.97]",
        selected ? "bg-accent text-accent-ink" : "bg-surface-2 text-ink hover:bg-[#234234]",
        className,
      )}
    />
  );
}

export function Badge({
  tone = "default",
  children,
  className,
}: {
  tone?: "default" | "accent" | "danger" | "warn" | "muted";
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold",
        tone === "default" && "bg-surface-2 text-ink",
        tone === "accent" && "bg-accent/15 text-accent",
        tone === "danger" && "bg-danger/15 text-danger",
        tone === "warn" && "bg-warn/15 text-warn",
        tone === "muted" && "bg-surface-2 text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Cargando"
      className={cn("inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

export function Loading() {
  return (
    <div className="flex justify-center py-16 text-accent">
      <Spinner className="size-7" />
    </div>
  );
}

/** Filas en gris con el tamaño de las reales, para que la lista no dé un salto al cargar. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-[76px] animate-pulse-soft rounded-2xl bg-surface" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface px-6 py-12 text-center">
      <span aria-hidden className="relative mb-2 grid size-14 place-items-center rounded-full border-2 border-line">
        <span className="absolute h-24 w-0.5 bg-line [mask-image:linear-gradient(transparent,black_20%_80%,transparent)]" />
        <span className="relative size-2 rounded-full bg-muted" />
      </span>
      <p className="text-lg font-bold">{title}</p>
      {text && <p className="max-w-sm text-[15px] leading-normal text-muted">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight text-balance">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Título de bloque dentro de una pantalla, con un enlace opcional a la derecha. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger/12 px-3.5 py-2.5 text-[15px] text-danger">
      {children}
    </p>
  );
}

export function InfoText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="status" className="rounded-xl bg-accent/12 px-3.5 py-2.5 text-[15px] text-accent">
      {children}
    </p>
  );
}

/**
 * Ventana: hoja que sube desde abajo en el móvil (se cierra arrastrándola) y cuadro centrado en escritorio.
 * Usa <dialog>, así que el foco se queda dentro, Escape cierra y el fondo queda inactivo.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <Sheet key="sheet" onClose={onClose} title={title}>
          {children}
        </Sheet>
      )}
    </AnimatePresence>
  );
}

function Sheet({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useDragControls();
  // Solo se monta en el navegador, al abrirse.
  const [hidden] = useState(() =>
    window.matchMedia("(min-width: 640px)").matches ? { opacity: 0, y: 16, scale: 0.98 } : { y: "100%" },
  );

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        // onCancel también llega desde los <input type="file"> de dentro.
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 flex size-full max-h-none max-w-none items-end justify-center bg-transparent text-ink backdrop:bg-transparent sm:items-center sm:p-4"
    >
      <m.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={springs.snappy}
        onClick={onClose}
        className="absolute inset-0 bg-[#04100a]/75"
      />
      <m.div
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 140 || info.velocity.y > 600) onClose();
        }}
        initial={hidden}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={hidden}
        transition={springs.gentle}
        className="relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-surface sm:max-w-lg sm:rounded-3xl"
      >
        <div
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") drag.start(e);
          }}
          className="touch-none px-5 pt-3 sm:pt-5"
        >
          <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2 className="min-w-0 text-xl font-bold tracking-tight">{title}</h2>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar" className="-mr-2">
              <X className="size-5" />
            </Button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </m.div>
    </dialog>
  );
}
