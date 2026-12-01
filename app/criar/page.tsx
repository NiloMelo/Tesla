"use client";
import { useState } from "react";
import { ImagePlus, Save, X } from "lucide-react";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { LIMITS, adapt, buildText, parseTags, type Variant } from "@/lib/adapt";
import { db } from "@/lib/db";

type Item = { id: string; file: File; url: string; kind: "image" | "video"; w: number; h: number };
const FRAME: Record<PlatformId, string> = { instagram: "aspect-[4/5]", tiktok: "aspect-[9/16]", youtube: "aspect-video" };

function readMeta(file: File): Promise<Item> {
  const url = URL.createObjectURL(file);
  const kind = file.type.startsWith("video") ? "video" : "image";
  const id = `${file.name}-${file.size}-${Math.random()}`;
  return new Promise((res) => {
    const done = (w: number, h: number) => res({ id, file, url, kind, w, h });
    if (kind === "image") { const i = new Image(); i.onload = () => done(i.naturalWidth, i.naturalHeight); i.onerror = () => done(0, 0); i.src = url; }
    else { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight); v.onerror = () => done(0, 0); v.src = url; }
  });
}

function warnings(p: PlatformId, items: Item[]): string[] {
  const w: string[] = [];
  if (!items.length) return ["Adicione ao menos uma mídia."];
  const hasVideo = items.some((i) => i.kind === "video");
  const first = items[0]; const r = first.h ? first.w / first.h : 1;
  if (p !== "instagram" && !hasVideo) w.push("Esta rede exige vídeo nesta versão.");
  if (p === "tiktok" && hasVideo && r > 0.7) w.push("Vídeo não está na vertical 9:16. Recorte automático virá na próxima etapa.");
  if (p === "instagram" && first.kind === "image" && (r < 0.8 || r > 1.91)) w.push("Proporção fora de 4:5 a 1,91:1 do Feed. Recorte automático virá na próxima etapa.");
  if (p === "youtube" && hasVideo && r < 1) w.push("Vídeo vertical: o YouTube pode tratá-lo como Short.");
  return w;
}

export default function Criar() {
  const [items, setItems] = useState<Item[]>([]);
  const [base, setBase] = useState({ caption: "", tagsRaw: "" });
  const [sel, setSel] = useState<PlatformId[]>(["instagram"]);
  const [custom, setCustom] = useState<Partial<Record<PlatformId, Variant>>>({});
  const [tab, setTab] = useState<PlatformId>("instagram");
  const [msg, setMsg] = useState("");

  const view = (p: PlatformId): Variant => custom[p] ?? adapt(p, base);
  const edit = (p: PlatformId, patch: Partial<Variant>) => setCustom((c) => ({ ...c, [p]: { ...view(p), ...patch } }));
  const active = sel.includes(tab) ? tab : sel[0];

  function toggle(p: PlatformId) {
    setSel((s) => { const n = s.includes(p) ? s.filter((x) => x !== p) : [...s, p]; if (n.length && !n.includes(tab)) setTab(n[0]); return n; });
  }
  async function add(files: FileList | null) {
    if (!files) return;
    const metas = await Promise.all(Array.from(files).filter((f) => /^(image|video)\//.test(f.type)).map(readMeta));
    setItems((i) => [...i, ...metas]);
  }
  function remove(id: string) { setItems((i) => { const x = i.find((m) => m.id === id); if (x) URL.revokeObjectURL(x.url); return i.filter((m) => m.id !== id); }); }

  async function saveDraft() {
    try {
      const postId = (await db.posts.add({ status: "draft", createdAt: Date.now() })) as number;
      for (const p of sel) { const v = view(p); await db.targets.add({ postId, platform: p, title: v.title, caption: buildText(v), hashtags: parseTags(v.tagsRaw).join(" "), status: "draft" }); }
      for (const m of items) await db.media.add({ postId, kind: m.kind, blob: m.file, width: m.w, height: m.h });
      setMsg("Rascunho salvo neste aparelho. Os arquivos originais não foram alterados.");
    } catch { setMsg("Não foi possível salvar: o armazenamento do navegador está indisponível."); }
  }

  const v = active ? view(active) : null;
  const text = v ? buildText(v) : "";
  const L = active ? LIMITS[active] : null;
  const cover = items[0];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Nova publicação</h1>

      <section className="rounded-xl bg-white border border-line p-4 space-y-3">
        <h2 className="font-bold">1. Mídia</h2>
        <label className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line p-5 text-sm font-semibold text-volt cursor-pointer hover:bg-mist">
          <ImagePlus size={18} /> Adicionar imagens ou vídeos
          <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
        {items.length > 0 && (
          <ul className="flex gap-3 overflow-x-auto">
            {items.map((m) => (
              <li key={m.id} className="relative shrink-0 w-24">
                {m.kind === "image" ? <img src={m.url} alt="" className="h-24 w-24 rounded-lg object-cover" /> : <video src={m.url} muted className="h-24 w-24 rounded-lg object-cover" />}
                <button aria-label="Remover" onClick={() => remove(m.id)} className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-white"><X size={14} /></button>
                <p className="mt-1 text-[11px] text-muted">{m.kind === "video" ? "Vídeo" : "Imagem"} {m.w}×{m.h}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl bg-white border border-line p-4 space-y-3">
        <h2 className="font-bold">2. Texto base</h2>
        <textarea value={base.caption} onChange={(e) => setBase({ ...base, caption: e.target.value })} rows={4} placeholder="Legenda ou descrição" className="w-full rounded-lg border border-line p-3 text-sm" />
        <input value={base.tagsRaw} onChange={(e) => setBase({ ...base, tagsRaw: e.target.value })} placeholder="Hashtags (ex.: #viagem #dicas)" className="w-full rounded-lg border border-line p-3 text-sm" />
      </section>

      <section className="rounded-xl bg-white border border-line p-4 space-y-4">
        <h2 className="font-bold">3. Redes</h2>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((p) => (
            <button key={p.id} onClick={() => toggle(p.id)} aria-pressed={sel.includes(p.id)}
              className={`rounded-full border px-4 py-2 text-sm font-bold ${sel.includes(p.id) ? "bg-ink text-white border-ink" : "border-line text-muted"}`}>{p.name}</button>
          ))}
        </div>

        {active && v && L && (
          <div className="space-y-3">
            <div className="flex gap-1 border-b border-line">
              {sel.map((id) => (
                <button key={id} onClick={() => setTab(id)} className={`px-3 py-2 text-sm font-bold border-b-2 -mb-px ${id === active ? "border-volt text-volt" : "border-transparent text-muted"}`}>
                  {PLATFORMS.find((p) => p.id === id)!.name}{custom[id] ? " ✎" : ""}
                </button>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                {L.title && (<>
                  <input value={v.title} onChange={(e) => edit(active, { title: e.target.value })} placeholder="Título" className="w-full rounded-lg border border-line p-3 text-sm" />
                  <p className={`text-xs ${v.title.length > L.title ? "text-red-600 font-bold" : "text-muted"}`}>{v.title.length}/{L.title} no título</p>
                </>)}
                <textarea value={v.caption} onChange={(e) => edit(active, { caption: e.target.value })} rows={5} className="w-full rounded-lg border border-line p-3 text-sm" />
                <input value={v.tagsRaw} onChange={(e) => edit(active, { tagsRaw: e.target.value })} className="w-full rounded-lg border border-line p-3 text-sm" />
                <p className={`text-xs ${text.length > L.chars ? "text-red-600 font-bold" : "text-muted"}`}>{text.length}/{L.chars} caracteres</p>
                <p className={`text-xs ${parseTags(v.tagsRaw).length > L.tags ? "text-red-600 font-bold" : "text-muted"}`}>{parseTags(v.tagsRaw).length}/{L.tags} hashtags</p>
                {warnings(active, items).map((w) => <p key={w} className="text-xs rounded-md bg-coil/25 p-2">{w}</p>)}
                {custom[active] && <button onClick={() => setCustom(({ [active]: _drop, ...rest }) => rest)} className="text-xs font-bold text-volt">Refazer a partir do texto base</button>}
              </div>
              <div>
                <p className="text-xs text-muted mb-1">Prévia aproximada (recorte central)</p>
                <div className={`${FRAME[active]} max-h-96 mx-auto rounded-xl bg-ink overflow-hidden`}>
                  {cover ? (cover.kind === "image" ? <img src={cover.url} alt="" className="size-full object-cover" /> : <video src={cover.url} muted controls className="size-full object-cover" />) : <div className="grid size-full place-items-center text-xs text-white/60">Sem mídia</div>}
                </div>
                <p className="mt-2 text-sm whitespace-pre-wrap break-words">{v.title && <strong className="block">{v.title}</strong>}{text.slice(0, 220)}{text.length > 220 ? "…" : ""}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={saveDraft} disabled={!sel.length || (!items.length && !base.caption)} className="inline-flex items-center gap-2 rounded-lg bg-volt px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Save size={16} /> Salvar rascunho</button>
        <button disabled title="Disponível na Etapa 4" className="rounded-lg border border-line px-4 py-2.5 text-sm font-bold text-muted opacity-60">Agendar (Etapa 4)</button>
        <button disabled title="Disponível na Etapa 4" className="rounded-lg border border-line px-4 py-2.5 text-sm font-bold text-muted opacity-60">Publicar agora (Etapa 4)</button>
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
    </div>
  );
}
