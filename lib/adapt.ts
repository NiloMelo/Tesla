import type { PlatformId } from "./platforms";

// Limites de referência. Serão reconfirmados na documentação oficial de cada API na Etapa 3/4.
export const LIMITS: Record<PlatformId, { chars: number; tags: number; title?: number }> = {
  instagram: { chars: 2200, tags: 30 },
  tiktok: { chars: 2200, tags: 5 }, // 5 é recomendação de uso, não limite rígido
  youtube: { chars: 5000, tags: 15, title: 100 },
};

export type Variant = { title: string; caption: string; tagsRaw: string };

export function parseTags(raw: string): string[] {
  const out: string[] = [];
  for (const t of raw.split(/[\s,]+/)) {
    const c = t.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
    if (c && !out.includes("#" + c)) out.push("#" + c);
  }
  return out;
}

export function buildText(v: Variant): string {
  const tags = parseTags(v.tagsRaw);
  return (tags.length ? `${v.caption.trim()}\n\n${tags.join(" ")}` : v.caption).trim();
}

/** Gera a versão de cada rede a partir do texto base (nunca copia cegamente). */
export function adapt(p: PlatformId, base: { caption: string; tagsRaw: string }): Variant {
  const L = LIMITS[p];
  const first = base.caption.split("\n")[0];
  return { title: L.title ? first.slice(0, L.title) : "", caption: base.caption, tagsRaw: parseTags(base.tagsRaw).slice(0, L.tags).join(" ") };
}
