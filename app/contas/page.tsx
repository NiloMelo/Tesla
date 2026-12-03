"use client";
import { useEffect, useState } from "react";
import { db, type Account } from "@/lib/db";
import { PLATFORMS } from "@/lib/platforms";
import { GOOGLE_CLIENT_ID } from "@/lib/config";
import { authorize, getChannel, getClientId, hasToken, preload, revoke, setClientId, uploadVideo } from "@/lib/youtube";

export default function Contas() {
  const [acc, setAcc] = useState<Account | null>(null);
  const [clientId, setCid] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("Teste TESLA");
  const [progress, setProgress] = useState<number | null>(null);
  const [videoId, setVideoId] = useState("");

  useEffect(() => {
    setCid(getClientId());
    db.accounts.where("platform").equals("youtube").first().then((a) => setAcc(a ?? null)).catch(() => {});
    if (getClientId()) preload().catch(() => {});
  }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e instanceof Error ? e.message : "Erro inesperado."); } finally { setBusy(false); }
  }

  const connect = () => run(async () => {
    setClientId(clientId);
    const ch = await getChannel();
    await db.accounts.where("platform").equals("youtube").delete();
    const id = await db.accounts.add({ platform: "youtube", externalId: ch.id, displayName: ch.title, accessTokenEnc: "", scopes: "youtube.upload youtube.readonly", status: "connected" });
    setAcc({ id: id as number, platform: "youtube", externalId: ch.id, displayName: ch.title, accessTokenEnc: "", scopes: "", status: "connected" });
    setMsg(`Conectado ao canal ${ch.title}.`);
  });
  const disconnect = () => run(async () => { revoke(); await db.accounts.where("platform").equals("youtube").delete(); setAcc(null); setMsg("Conta desconectada e acesso revogado."); });
  const send = () => run(async () => {
    if (!file) throw new Error("Escolha um vídeo.");
    setProgress(0); setVideoId("");
    try { setVideoId(await uploadVideo(file, { title, description: "Enviado pelo TESLA (teste).", privacy: "private" }, setProgress)); }
    finally { setProgress(null); }
  });

  const input = "w-full rounded-lg border border-line p-3 text-sm";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Contas</h1>

      <section className="rounded-xl bg-white border border-line p-4 space-y-3">
        <div className="flex items-center gap-3">
          <span className="size-3 rounded-full" style={{ background: PLATFORMS[2].color }} aria-hidden />
          <h2 className="font-bold flex-1">YouTube</h2>
          <span className="text-sm text-muted">{acc ? `${acc.displayName}${hasToken() ? "" : " (reautorizar ao enviar)"}` : "Não conectada"}</span>
        </div>
        {!acc && !GOOGLE_CLIENT_ID && <input value={clientId} onChange={(e) => setCid(e.target.value)} placeholder="ID do cliente OAuth do Google (termina em .apps.googleusercontent.com)" className={input} />}
        <div className="flex gap-3">
          {!acc ? <button onClick={connect} disabled={busy || (!GOOGLE_CLIENT_ID && !clientId.trim())} className="rounded-lg bg-volt px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Entrar com o YouTube</button>
                : <button onClick={disconnect} disabled={busy} className="rounded-lg border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700">Desconectar</button>}
        </div>
        <p className="text-xs text-muted">Permissões: enviar vídeos e ler o nome do canal. O acesso dura cerca de 1 hora e depois é pedido de novo. Senhas nunca passam pelo TESLA.</p>
      </section>

      {acc && (
        <section className="rounded-xl bg-white border border-line p-4 space-y-3">
          <h2 className="font-bold">Teste de envio (privado)</h2>
          <p className="text-xs text-muted">Envia um vídeo real ao seu canal como <strong>privado</strong>, para validar a integração. Consome parte da cota diária da API.</p>
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className={input} />
          <button onClick={send} disabled={busy || !file} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Enviar teste</button>
          {progress !== null && <div role="progressbar" aria-valuenow={Math.round(progress * 100)} className="h-2 rounded bg-mist"><div className="h-2 rounded bg-volt" style={{ width: `${progress * 100}%` }} /></div>}
          {videoId && <p className="text-sm font-semibold">Enviado. <a className="text-volt underline" href={`https://studio.youtube.com/video/${videoId}/edit`} target="_blank" rel="noreferrer">Abrir no YouTube Studio</a></p>}
        </section>
      )}

      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}

      <section className="rounded-xl border border-dashed border-line bg-white p-4 text-sm text-muted space-y-1">
        <p><strong className="text-ink">Instagram e TikTok</strong>: próximas, depois do YouTube. Dependem de app aprovado pela Meta e pelo TikTok.</p>
      </section>
    </div>
  );
}
