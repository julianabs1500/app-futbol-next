"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { springs } from "@/lib/motion";
import { listenForeground } from "@/lib/messaging";

/**
 * Con la app abierta, Firebase no muestra la notificación del sistema:
 * la entrega a la página. Este aviso la enseña dentro de la app.
 */
export function PushToast() {
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    let unsub: (() => void) | undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    listenForeground((title, body) => {
      setToast({ title, body });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 7000);
    }).then((u) => {
      if (cancelled) u();
      else unsub = u;
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsub?.();
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] mx-auto max-w-md">
      <AnimatePresence>
        {toast && (
          <m.div
            role="status"
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={springs.gentle}
            className="pointer-events-auto flex gap-3 rounded-2xl bg-surface-2 p-4 shadow-2xl shadow-black/60"
          >
            <Bell aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{toast.title}</p>
              {toast.body && <p className="mt-0.5 text-[15px] text-muted">{toast.body}</p>}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Cerrar"
              className="-m-2.5 grid size-11 place-items-center rounded-xl text-muted hover:text-ink"
            >
              <X aria-hidden className="size-5" />
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
