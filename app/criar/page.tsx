"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePlus, ImagePlus, Save, Trash2, X } from "lucide-react";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { LIMITS, adapt, buildText, parseTags, type Variant } from "@/lib/adapt";
import { db, deleteDraft, type EditorState } from "@/lib/db";
import { getClientId, preload, uploadVideo } from "@/lib/youtube";
import { CropView, FORMATS, DEFAULT_POS, cropImage, type Pos } from "@/components/crop-editor";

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
  if (!items.length) return ["Adicione ao menos uma mídia."];
  if (p !== "instagram" && !items.some((i) => i.kind === "video")) return ["Esta rede exige vídeo nesta versão."];
  return [];
}

export default function Criar() {
  const [items, setItems] = useState<Item[]>([]);
  const [base, setBase] = useState({ caption: "", tagsRaw: "" });
  const [sel, setSel] = useState<PlatformId[]>(["instagram"]);
  const [custom, setCustom] = useState<Partial<Record<PlatformId, Variant>>>({});
  const [tab, setTab] = useState<PlatformId>("instagram");
  const [msg, setMsg] = useState("");
  const [fmt, setFmt] = useState<Record<PlatformId, string>>({ instagram: "feed", tiktok: "vertical", youtube: "wide" });
  const [pos, setPos] = useState<Record<string, Pos>>({});
  const [curId, setCurId] = useState("");
  const [postId, setPostId] = useState<number | null>(null);
  const router = useRouter();
  const [ytPriv, setYtPriv] = useState<"private" | "unlisted" | "public">("private");
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState<number | null>(null);
  const [ytLink, setYtLink] = useState("");
  useEffect(() => { if (getClientId()) preload().catch(() => {}); }, []);

  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("id"));
    if (!id) return;
    (async () => {
      try {
        const post = await db.posts.get(id);
        if (!post) { setMsg("Rascunho não encontrado."); return; }
        const rows = (await db.media.where("postId").equals(id).toArray()).filter((m) => !m.platform);
        setItems(rows.map((m) => ({ id: m.itemId ?? String(m.id), file: new File([m.blob], m.name ?? "midia", { type: m.blob.type }), url: URL.createObjectURL(m.blob), kind: m.kind, w: m.width ?? 0, h: m.height ?? 0 })));
        const e = post.editor;
        if (e) { setBase(e.base); setSel(e.sel); setCustom(e.custom); setFmt(e.fmt); setPos(e.pos); setAud(e.aud); setTab(e.tab); }
        else {
          const t = await db.targets.where("postId").equals(id).toArray();
          if (t.length) { setBase({ caption: t[0].caption, tagsRaw: "" }); setSel(t.map((x) => x.platform)); setTab(t[0].platform); }
        }
        setPostId(id);
      } catch { setMsg("Não foi possível abrir o rascunho."); }
    })();
  }, []);
  const [aud, setAud] = useState<"all" | "close_friends">("all");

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
      const keyOf = (p: PlatformId, fid: string, id: string) => pos[`${p}:${fid}:${id}`] ?? DEFAULT_POS;
      const fOf = (p: PlatformId) => FORMATS[p].find((x) => x.id === fmt[p]) ?? FORMATS[p][0];
      // Recortes são gerados antes da transação (o canvas é assíncrono).
      const derived: { p: PlatformId; blob: Blob }[] = [];
      for (const p of sel) for (const m of items) if (m.kind === "image" && m.w > 0) derived.push({ p, blob: await cropImage(m.file, fOf(p), keyOf(p, fOf(p).id, m.id)) });
      const editor: EditorState = { base, sel, custom, fmt, pos, aud, tab: active };
      const now = Date.now();
      const pid = await db.transaction("rw", db.posts, db.targets, db.media, async () => {
        let id: number;
        if (postId) {
          id = postId;
          await db.targets.where("postId").equals(id).delete();
          await db.media.where("postId").equals(id).delete();
          await db.posts.update(id, { editor, updatedAt: now });
        } else id = (await db.posts.add({ status: "draft", createdAt: now, updatedAt: now, editor })) as number;
        for (const p of sel) {
          const v = view(p); const f = fOf(p);
          await db.targets.add({ postId: id, platform: p, format: f.id, title: v.title, audience: p === "instagram" ? aud : undefined, caption: buildText(v), hashtags: parseTags(v.tagsRaw).join(" "), status: "draft", crops: items.map((m) => keyOf(p, f.id, m.id)) });
        }
        for (const d of derived) await db.media.add({ postId: id, platform: d.p, kind: "image", blob: d.blob });
        for (const m of items) await db.media.add({ postId: id, itemId: m.id, name: m.file.name, kind: m.kind, blob: m.file, width: m.w, height: m.h });
        return id;
      });
      setPostId(pid);
      window.history.replaceState(null, "", `${window.location.pathname}?id=${pid}`);
      setMsg("Rascunho salvo neste aparelho, com o recorte de cada rede. Os arquivos originais não foram alterados.");
    } catch { setMsg("Não foi possível salvar: o armazenamento do navegador está indisponível."); }
  }

  async function markPublished(videoId: string, v: Variant) {
    const now = Date.now();
    await db.transaction("rw", db.posts, db.targets, db.media, async () => {
      let id: number;
      if (postId) {
        id = postId;
        await db.targets.where("postId").equals(id).delete();
        await db.media.where("postId").equals(id).delete();
        await db.posts.update(id, { status: "published", updatedAt: now });
      } else id = (await db.posts.add({ status: "published", createdAt: now, updatedAt: now })) as number;
      await db.targets.add({ postId: id, platform: "youtube", format: fmt.youtube, title: v.title, caption: buildText(v), hashtags: parseTags(v.tagsRaw).join(" "), status: "published", externalUrl: `https://www.youtube.com/watch?v=${videoId}`, publishedAt: now });
    });
  }

  async function publishYoutube() {
    const video = items.find((i) => i.kind === "video");
    const v = view("youtube");
    if (!video) { setMsg("Adicione um vídeo para publicar no YouTube."); return; }
    if (!v.title.trim()) { setMsg("Escreva um título na aba do YouTube."); return; }
    const acc = await db.accounts.where("platform").equals("youtube").first();
    if (!acc) { setMsg("Conecte o YouTube na página Contas antes de publicar."); return; }
    const label = { private: "privado", unlisted: "não listado", public: "público" }[ytPriv];
    if (!window.confirm(`Publicar "${v.title}" no canal ${acc.displayName} como ${label}?`)) return;
    setBusy(true); setMsg(""); setYtLink(""); setProg(0);
    try {
      const id = await uploadVideo(video.file, { title: v.title, description: buildText(v), privacy: ytPriv }, setProg);
      await markPublished(id, v);
      setPostId(null); window.history.replaceState(null, "", window.location.pathname);
      setYtLink(`https://www.youtube.com/watch?v=${id}`);
      setMsg(`Publicado no YouTube (${label}).`);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Falha ao publicar."); }
    finally { setBusy(false); setProg(null); }
  }

  async function removeDraft() {
    if (!postId || !window.confirm("Excluir este rascunho? Isso não pode ser desfeito.")) return;
    await deleteDraft(postId);
    router.push("/rascunhos");
  }

  function novo() {
    items.forEach((i) => URL.revokeObjectURL(i.url));
    setItems([]); setBase({ caption: "", tagsRaw: "" }); setSel(["instagram"]); setCustom({}); setPos({});
    setFmt({ instagram: "feed", tiktok: "vertical", youtube: "wide" }); setAud("all"); setTab("instagram"); setCurId(""); setPostId(null); setMsg("");
    window.history.replaceState(null, "", window.location.pathname);
  }

  const pf = active ?? "instagram";
  const curFmt = FORMATS[pf].find((f) => f.id === fmt[pf]) ?? FORMATS[pf][0];
  const cur = items.find((i) => i.id === curId) ?? items[0];
  const curPos = cur ? pos[`${pf}:${curFmt.id}:${cur.id}`] ?? DEFAULT_POS : DEFAULT_POS;
  const v = active ? view(active) : null;
  const text = v ? buildText(v) : "";
  const L = active ? LIMITS[active] : null;
  const cover = items[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">{postId ? "Editar rascunho" : "Nova publicação"}</h1>
        <Link href="/rascunhos" className="text-sm font-bold text-volt">Ver rascunhos</Link>
      </div>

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
                {active === "youtube" && (
                  <label className="flex items-center gap-2 text-xs font-bold text-muted">Visibilidade
                    <select value={ytPriv} onChange={(e) => setYtPriv(e.target.value as typeof ytPriv)} className="rounded-md border border-line bg-white p-2 text-sm text-ink">
                      <option value="private">Privado</option><option value="unlisted">Não listado</option><option value="public">Público</option>
                    </select>
                  </label>
                )}
                {warnings(active, items).map((w) => <p key={w} className="text-xs rounded-md bg-coil/25 p-2">{w}</p>)}
                {custom[active] && <button onClick={() => setCustom(({ [active]: _drop, ...rest }) => rest)} className="text-xs font-bold text-volt">Refazer a partir do texto base</button>}
              </div>
              <div>
                <p className="text-xs text-muted mb-1">Ajuste da mídia: arraste para reposicionar</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {FORMATS[pf].map((f) => (
                    <button key={f.id} onClick={() => setFmt((x) => ({ ...x, [pf]: f.id }))} className={`rounded-full border px-3 py-1 text-xs font-bold ${curFmt.id === f.id ? "bg-volt text-white border-volt" : "border-line text-muted"}`}>{f.label}</button>
                  ))}
                </div>
                {active === "instagram" && (curFmt.id === "reels" || curFmt.id === "story") && (
                  <div className="mb-3 space-y-2">
                    <div className="flex gap-2">
                      {([["all", "Todos"], ["close_friends", "Melhores amigos"]] as const).map(([id, label]) => (
                        <button key={id} onClick={() => setAud(id)} aria-pressed={aud === id} className={`rounded-full border px-3 py-1 text-xs font-bold ${aud === id ? "bg-ink text-white border-ink" : "border-line text-muted"}`}>{label}</button>
                      ))}
                    </div>
                    {aud === "close_friends" && <p className="text-xs rounded-md bg-coil/25 p-2">Não encontrei publicação só para Melhores Amigos na documentação oficial do Instagram. O TESLA guarda sua escolha, mas essa publicação pode precisar ser finalizada pelo app do Instagram. Confirmo isso antes da Etapa 4.</p>}
                    {curFmt.id === "story" && <p className="text-xs text-muted">Stories expiram em 24 horas e normalmente não exibem legenda.</p>}
                  </div>
                )}
                {items.length > 1 && (
                  <div className="flex gap-2 mb-2 overflow-x-auto">
                    {items.map((m, i) => (
                      <button key={m.id} onClick={() => setCurId(m.id)} className={`shrink-0 rounded-md border px-2 py-1 text-xs font-bold ${m.id === (cur?.id) ? "border-volt text-volt" : "border-line text-muted"}`}>Mídia {i + 1}</button>
                    ))}
                  </div>
                )}
                {cur ? <CropView item={cur} fmt={curFmt} pos={curPos} onPos={(p) => setPos((x) => ({ ...x, [`${pf}:${curFmt.id}:${cur.id}`]: p }))} /> : <div className="grid h-40 place-items-center rounded-xl bg-ink text-xs text-white/60">Sem mídia</div>}
                {cur?.kind === "video" && <p className="mt-2 text-xs text-muted">O recorte do vídeo fica salvo e será aplicado na publicação (Etapa 4). Imagens já geram a cópia recortada ao salvar.</p>}
                <p className="mt-2 text-sm whitespace-pre-wrap break-words">{v.title && <strong className="block">{v.title}</strong>}{text.slice(0, 220)}{text.length > 220 ? "…" : ""}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={saveDraft} disabled={!sel.length || (!items.length && !base.caption)} className="inline-flex items-center gap-2 rounded-lg bg-volt px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Save size={16} /> Salvar rascunho</button>
        <button disabled title="Disponível na Etapa 4" className="rounded-lg border border-line px-4 py-2.5 text-sm font-bold text-muted opacity-60">Agendar (Etapa 4)</button>
        <button onClick={publishYoutube} disabled={busy || !sel.includes("youtube")} title={sel.includes("youtube") ? "" : "Selecione o YouTube"} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">{busy ? "Enviando…" : "Publicar no YouTube"}</button>
        {postId && <button onClick={novo} className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-bold"><FilePlus size={16} /> Novo</button>}
        {postId && <button onClick={removeDraft} className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700"><Trash2 size={16} /> Excluir rascunho</button>}
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
      {prog !== null && <div role="progressbar" aria-valuenow={Math.round(prog * 100)} className="h-2 rounded bg-mist"><div className="h-2 rounded bg-volt" style={{ width: `${prog * 100}%` }} /></div>}
      {ytLink && <p className="text-sm font-semibold"><a className="text-volt underline" href={ytLink} target="_blank" rel="noreferrer">Abrir no YouTube</a></p>}
      {sel.some((p) => p !== "youtube") && <p className="text-xs text-muted">Instagram e TikTok ainda não publicam: só o YouTube é enviado. O recorte de vídeo ainda não é aplicado; o arquivo original é enviado.</p>}
    </div>
  );
}
