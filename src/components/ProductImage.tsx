import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

/** Foto del producto o, si la tienda no la ha subido, un hueco neutro. */
export function ProductImage({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} loading="lazy" className={cn("size-full object-cover", className)} />;
  }
  return (
    <span className={cn("grid size-full place-items-center text-muted/60", className)}>
      <ShoppingBag aria-hidden className="size-1/4 min-h-5 min-w-5" strokeWidth={1.25} />
    </span>
  );
}
