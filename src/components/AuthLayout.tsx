import type { ReactNode } from "react";
import { PitchLines } from "./PitchLines";

/** Acceso: el campo arriba en el móvil y a la izquierda en escritorio. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      <div aria-hidden className="relative h-[26dvh] min-h-40 shrink-0 overflow-hidden lg:h-auto">
        <PitchLines className="absolute inset-0 size-full" />
      </div>
      <main className="flex flex-1 justify-center px-5 pt-8 pb-10 lg:items-center lg:py-10">
        <div className="w-full max-w-sm animate-enter">
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight">{title}</h1>
          <p className="mt-2.5 mb-8 text-base text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
