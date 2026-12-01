"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PenSquare, Trash2 } from "lucide-react";
import { db, deleteDraft, type Post } from "@/lib/db";
import { PLATFORMS } from "@/lib/platforms";

type Row = { post: Post; platforms: string[]; thumb?: string; kind?: "image" | "video"; text: string };

export default function Rascunhos() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const urls = useRef<string[]>([]);

  async function load() {
    urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = [];
    const posts = (await db.posts.where("status").equals("draft").toArray()).sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt));
    const out: Row[] = [];
    for (const post of posts) {
      const id = post.id!;
      const targets = await db.targets.where("postId").equals(id).toArray();
      const media = (await db.media.where("postId").equals(id).toArray()).find((m) => !m.platform);
      let thumb: string | undefined;
      if (media) { thumb = URL.createObjectURL(media.blob); urls.current.push(thumb); }
      out.push({ post, platforms: targets.map((t) => PLATFORMS.find((p) => p.id === t.platform)?.name ?? t.platform), thumb, kind: media?.kind, text: post.editor?.base.caption || targets[0]?.caption || "" });
    }
    setRows(out);
  }
  useEffect(() => { load().catch(() => setRows([])); return () => urls.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  async function remove(id: number) {
    if (!window.confirm("Excluir este rascunho? Isso não pode ser desfeito.")) return;
    await deleteDraft(id); await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">Rascunhos</h1>
        <Link href="/criar" className="inline-flex items-center gap-2 rounded-lg bg-volt px-4 py-2.5 text-sm font-bold text-white"><PenSquare size={16} /> Nova publicação</Link>
      </div>
      {rows === null ? <p className="text-sm text-muted">Carregando…</p> : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-6 text-sm text-muted">Nenhum rascunho salvo ainda.</div>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ post, platforms, thumb, kind, text }) => (
            <li key={post.id} className="flex gap-3 rounded-xl border border-line bg-white p-3">
              <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-mist">
                {thumb && (kind === "video" ? <video src={`${thumb}#t=0.1`} muted preload="metadata" className="size-full object-cover" /> : <img src={thumb} alt="" className="size-full object-cover" />)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">{new Date(post.updatedAt ?? post.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
                <p className="truncate text-sm font-semibold">{text.trim() || "(sem texto)"}</p>
                <p className="text-xs text-muted">{platforms.join(", ") || "Sem rede"}</p>
                <div className="mt-2 flex gap-4">
                  <Link href={`/criar?id=${post.id}`} className="text-sm font-bold text-volt">Abrir</Link>
                  <button onClick={() => remove(post.id!)} className="inline-flex items-center gap-1 text-sm font-bold text-red-700"><Trash2 size={14} /> Excluir</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
