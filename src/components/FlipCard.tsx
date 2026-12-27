"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const MAX_TILT = 9;

/** La carta en la mano: sigue al ratón con un brillo y se gira al tocarla. */
export function FlipCard({ front, back }: { front: ReactNode; back: ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const x = useSpring(px, springs.follow);
  const y = useSpring(py, springs.follow);
  const rotateY = useTransform(x, [0, 1], [-MAX_TILT, MAX_TILT]);
  const rotateX = useTransform(y, [0, 1], [MAX_TILT, -MAX_TILT]);
  const gx = useTransform(x, (v) => `${v * 100}%`);
  const gy = useTransform(y, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.55), transparent 55%)`;

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  }

  function reset() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <div className="group [perspective:1100px]" onPointerMove={onPointerMove} onPointerLeave={reset}>
      <m.div style={{ rotateX, rotateY }} className="[transform-style:preserve-3d]">
        <m.button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label={flipped ? "Ver el frente de la carta" : "Girar la carta para ver tus últimos partidos"}
          initial={{ rotateY: -90, opacity: 0 }}
          animate={{ rotateY: flipped ? 180 : 0, opacity: 1 }}
          transition={springs.flip}
          className="relative block rounded-3xl text-left [transform-style:preserve-3d]"
        >
          <Face hidden={flipped}>
            {front}
            <m.span
              aria-hidden
              style={{ background: sheen }}
              className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
            />
          </Face>
          <Face hidden={!flipped} className="absolute inset-0 [transform:rotateY(180deg)]">
            {back}
          </Face>
        </m.button>
      </m.div>
    </div>
  );
}

function Face({ hidden, className, children }: { hidden: boolean; className?: string; children: ReactNode }) {
  return (
    <span aria-hidden={hidden} className={cn("block [backface-visibility:hidden]", className)}>
      {children}
    </span>
  );
}
