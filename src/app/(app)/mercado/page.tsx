"use client";

import { useState } from "react";
import { collection, query, where } from "firebase/firestore";
import { ExternalLink } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { buttonClass, Chip, CopyButton, EmptyState, Modal, PageHeader } from "@/components/ui";
import { useStores } from "@/lib/data";
import { db } from "@/lib/firebase";
import { useCollection } from "@/lib/hooks";
import type { Product } from "@/lib/types";
import { euros } from "@/lib/utils";

function finalPrice(p: Pick<Product, "price" | "discountPct">) {
  return Math.round(p.price * (1 - (p.discountPct || 0) / 100) * 100) / 100;
}

export default function MercadoPage() {
  const { data: products, loading } = useCollection<Product>(
    query(collection(db, "products"), where("active", "==", true)),
    "products-active",
  );
  const { data: stores } = useStores();
  const [store, setStore] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  const list = products
    .filter((p) => !store || p.storeId === store)
    .sort((a, b) => b.discountPct - a.discountPct);
  const storeName = (id: string) => stores.find((s) => s.id === id)?.name ?? "Tienda";

  return (
    <div>
      <PageHeader title="Mercado" subtitle="Descuentos exclusivos para jugadores de la liga" />

      {stores.length > 1 && (
        <div role="group" aria-label="Tiendas" className="scroll-row -mx-4 mb-6 flex gap-2 px-4 md:mx-0 md:px-0">
          {[{ id: "", name: "Todas" }, ...stores].map((s) => (
            <Chip key={s.id} selected={store === s.id} onClick={() => setStore(s.id)}>
              {s.name}
            </Chip>
          ))}
        </div>
      )}

      {loading ? (
        <div role="status" aria-label="Cargando" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] animate-pulse-soft rounded-2xl bg-surface" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState title="Pronto habrá ofertas" text="Estamos cerrando acuerdos con tiendas de material deportivo." />
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-4">
          {list.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className="group flex flex-col rounded-2xl text-left transition-transform duration-150 active:scale-[0.98]"
            >
              <span className="relative block aspect-square w-full overflow-hidden rounded-2xl bg-surface">
                <ProductImage src={p.imageUrl} name={p.name} className="transition-transform duration-300 ease-out-soft group-hover:scale-[1.03]" />
                {p.discountPct > 0 && (
                  <span className="absolute top-2 left-2 rounded-lg bg-accent px-2 py-1 font-display text-lg font-extrabold leading-none text-accent-ink">
                    −{p.discountPct}%
                  </span>
                )}
              </span>
              <span className="mt-2.5 block text-[13px] text-muted">{storeName(p.storeId)}</span>
              <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.name}</span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-xl font-extrabold tabular-nums">{euros(finalPrice(p))}</span>
                {p.discountPct > 0 && (
                  <span className="text-sm tabular-nums text-muted line-through">
                    <span className="sr-only">Antes </span>
                    {euros(p.price)}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ""}>
        {selected && (
          <div className="flex flex-col gap-5">
            {selected.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected.imageUrl} alt="" className="max-h-72 w-full rounded-2xl object-cover" />
            )}
            <div>
              <p className="flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-extrabold leading-none tabular-nums">{euros(finalPrice(selected))}</span>
                {selected.discountPct > 0 && <span className="tabular-nums text-muted line-through">{euros(selected.price)}</span>}
              </p>
              <p className="mt-2 text-[15px] text-muted">
                {storeName(selected.storeId)}
                {selected.discountPct > 0 && ` · ${selected.discountPct}% de descuento para la liga`}
              </p>
            </div>
            {selected.description && <p className="text-base leading-normal">{selected.description}</p>}
            {selected.couponCode && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-bg p-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted">Código de descuento</p>
                  <p className="truncate font-display text-2xl font-extrabold tracking-wider">{selected.couponCode}</p>
                </div>
                <CopyButton value={selected.couponCode} />
              </div>
            )}
            {selected.link && (
              <a href={selected.link} target="_blank" rel="noreferrer" className={buttonClass({ size: "lg" })}>
                <ExternalLink aria-hidden className="size-5" /> Ir a la tienda
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
