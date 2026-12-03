// YouTube Data API v3 direto do navegador, via Google Identity Services (token de acesso curto, sem chave secreta).
// O token fica só na memória; ao expirar (cerca de 1 hora) o app pede autorização de novo.
import { GOOGLE_CLIENT_ID } from "./config";
const SCOPE = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
type TokenResp = { access_token?: string; expires_in?: number; error?: string };
declare global { interface Window { google?: any } } // eslint-disable-line @typescript-eslint/no-explicit-any
let token: { value: string; exp: number } | null = null;

export const getClientId = () => { if (GOOGLE_CLIENT_ID) return GOOGLE_CLIENT_ID; try { return localStorage.getItem("tesla.youtube.clientId") ?? ""; } catch { return ""; } };
export const setClientId = (v: string) => { try { localStorage.setItem("tesla.youtube.clientId", v.trim()); } catch { /* ignora */ } };
export const hasToken = () => !!token && token.exp > Date.now();

export function preload(): Promise<void> {
  return new Promise((res, rej) => {
    if (window.google?.accounts?.oauth2) return res();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => res(); s.onerror = () => rej(new Error("Não foi possível carregar o login do Google (sem internet?)."));
    document.head.appendChild(s);
  });
}

export async function authorize(): Promise<string> {
  const clientId = getClientId();
  if (!clientId) throw new Error("Informe o ID do cliente do Google.");
  if (token && token.exp > Date.now() + 60_000) return token.value;
  await preload();
  return new Promise((res, rej) => {
    const c = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: SCOPE,
      callback: (r: TokenResp) => {
        if (r.error || !r.access_token) return rej(new Error(r.error ?? "Autorização negada."));
        token = { value: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 }; res(r.access_token);
      },
      error_callback: (e: { type?: string }) => rej(new Error(e.type === "popup_closed" ? "A janela foi fechada antes de concluir." : "Falha na autorização.")),
    });
    c.requestAccessToken({ prompt: "" });
  });
}

export function revoke() { if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token.value, () => {}); token = null; }

export async function getChannel(): Promise<{ id: string; title: string }> {
  const t = await authorize();
  const r = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: `Bearer ${t}` } });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message ?? "Erro ao ler o canal.");
  const c = j.items?.[0];
  if (!c) throw new Error("Esta conta Google não tem um canal do YouTube.");
  return { id: c.id, title: c.snippet.title };
}

/** Envio resumível oficial (videos.insert). Retorna o ID do vídeo. */
export async function uploadVideo(file: File, meta: { title: string; description: string; privacy: "private" | "unlisted" | "public" }, onProgress: (p: number) => void): Promise<string> {
  const t = await authorize();
  const type = file.type || "video/*";
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(file.size), "X-Upload-Content-Type": type },
    body: JSON.stringify({ snippet: { title: meta.title.slice(0, 100), description: meta.description }, status: { privacyStatus: meta.privacy, selfDeclaredMadeForKids: false } }),
  });
  if (!init.ok) { const j = await init.json().catch(() => ({})); throw new Error(j.error?.message ?? `Erro ${init.status} ao iniciar o envio.`); }
  const url = init.headers.get("Location");
  if (!url) throw new Error("O navegador não recebeu o endereço de envio do YouTube. Isso exigirá o app instalável ou o relé.");
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url); x.setRequestHeader("Content-Type", type);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) { try { res(JSON.parse(x.responseText).id as string); } catch { rej(new Error("Resposta inesperada do YouTube.")); } }
      else rej(new Error(`Erro ${x.status} durante o envio.`));
    };
    x.onerror = () => rej(new Error("Falha de rede durante o envio."));
    x.send(file);
  });
}
