"use client";
import { useRef } from "react";
import type { PlatformId } from "@/lib/platforms";

export type Fmt = { id: string; label: string; r: number; out: [number, number] };
export type Pos = { zoom: number; x: number; y: number };
export const DEFAULT_POS: Pos = { zoom: 1, x: 0.5, y: 0.5 };

export const FORMATS: Record<PlatformId, Fmt[]> = {
  instagram: [
    { id: "feed", label: "Feed 4:5", r: 4 / 5, out: [1080, 1350] },
    { id: "square", label: "Quadrado 1:1", r: 1, out: [1080, 1080] },
    { id: "wide", label: "Paisagem 1,91:1", r: 1.91, out: [1080, 566] },
    { id: "reels", label: "Reels 9:16", r: 9 / 16, out: [1080, 1920] },
    { id: "story", label: "Story 9:16", r: 9 / 16, out: [1080, 1920] },
  ],
  tiktok: [{ id: "vertical", label: "Vertical 9:16", r: 9 / 16, out: [1080, 1920] }],
  youtube: [
    { id: "wide", label: "Vídeo 16:9", r: 16 / 9, out: [1920, 1080] },
    { id: "short", label: "Short 9:16", r: 9 / 16, out: [1080, 1920] },
  ],
};

/** Área da origem (em pixels) que aparece no enquadramento. */
export function region(iw: number, ih: number, r: number, p: Pos) {
  const vw = Math.min(iw, ih * r) / p.zoom, vh = vw / r;
  const cx = Math.min(Math.max(p.x * iw, vw / 2), iw - vw / 2);
  const cy = Math.min(Math.max(p.y * ih, vh / 2), ih - vh / 2);
  return { vw, vh, cx, cy };
}

/** Gera uma CÓPIA recortada (JPEG). O arquivo original nunca é alterado. */
export function cropImage(file: File, f: Fmt, p: Pos): Promise<Blob> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const { vw, vh, cx, cy } = region(img.naturalWidth, img.naturalHeight, f.r, p);
      const ow = Math.min(f.out[0], Math.round(vw)); const oh = Math.round(ow / f.r);
      const c = document.createElement("canvas"); c.width = ow; c.height = oh;
      c.getContext("2d")!.drawImage(img, cx - vw / 2, cy - vh / 2, vw, vh, 0, 0, ow, oh);
      c.toBlob((b) => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error("falha ao recortar")); }, "image/jpeg", 0.92);
    };
    img.onerror = () => rej(new Error("imagem inválida")); img.src = url;
  });
}

type Media = { url: string; kind: "image" | "video"; w: number; h: number };

export function CropView({ item, fmt, pos, onPos }: { item: Media; fmt: Fmt; pos: Pos; onPos: (p: Pos) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const g = item.w > 0 && item.h > 0 ? region(item.w, item.h, fmt.r, pos) : null;
  const style = g ? { position: "absolute" as const, maxWidth: "none", width: `${(item.w / g.vw) * 100}%`, height: `${(item.h / g.vh) * 100}%`, left: `${(0.5 - g.cx / g.vw) * 100}%`, top: `${(0.5 - g.cy / g.vh) * 100}%` } : undefined;
  const cls = "pointer-events-none select-none " + (g ? "" : "size-full object-cover");

  return (
    <div>
      <div ref={ref} className="relative mx-auto overflow-hidden rounded-xl bg-ink touch-none cursor-grab active:cursor-grabbing"
        style={{ aspectRatio: String(fmt.r), width: fmt.r < 1 ? Math.round(420 * fmt.r) : "100%", maxWidth: "100%" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={() => { drag.current = null; }}
        onPointerMove={(e) => {
          if (!drag.current || !g || !ref.current) return;
          const rect = ref.current.getBoundingClientRect();
          const dx = (e.clientX - drag.current.x) / rect.width, dy = (e.clientY - drag.current.y) / rect.height;
          drag.current = { x: e.clientX, y: e.clientY };
          onPos({ ...pos, x: (g.cx - dx * g.vw) / item.w, y: (g.cy - dy * g.vh) / item.h });
        }}>
        {item.kind === "image"
          ? <img src={item.url} alt="" draggable={false} style={style} className={cls} />
          : <video src={item.url} muted autoPlay loop playsInline style={style} className={cls} />}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex flex-1 items-center gap-2 text-xs font-bold text-muted">Zoom
          <input type="range" min={1} max={3} step={0.05} value={pos.zoom} onChange={(e) => onPos({ ...pos, zoom: Number(e.target.value) })} className="flex-1" />
        </label>
        <button onClick={() => onPos(DEFAULT_POS)} className="text-xs font-bold text-volt">Centralizar</button>
      </div>
    </div>
  );
}
