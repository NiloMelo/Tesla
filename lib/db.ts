// Banco local no aparelho (IndexedDB). Nada sai do celular/computador.
// Etapa 3: tokens das redes serão criptografados com WebCrypto (chave não exportável) antes de salvar.
import Dexie, { type Table } from "dexie";
import type { PlatformId } from "./platforms";

export interface Account { id?: number; platform: PlatformId; externalId: string; displayName: string; accessTokenEnc: string; refreshTokenEnc?: string; expiresAt?: number; scopes: string; status: "connected" | "expired" | "error"; }
export interface Post { id?: number; status: "draft" | "scheduled" | "published" | "failed"; scheduledAt?: number; createdAt: number; }
export interface PostTarget { id?: number; postId: number; platform: PlatformId; format?: string; title?: string; audience?: "all" | "close_friends"; caption: string; hashtags: string; status: string; crops?: { zoom: number; x: number; y: number }[]; error?: string; externalUrl?: string; publishedAt?: number; }
export interface Media { id?: number; postId: number; platform?: PlatformId; kind: "image" | "video"; blob: Blob; width?: number; height?: number; }

class TeslaDB extends Dexie {
  accounts!: Table<Account, number>; posts!: Table<Post, number>; targets!: Table<PostTarget, number>; media!: Table<Media, number>;
  constructor() {
    super("tesla");
    this.version(1).stores({ accounts: "++id, platform", posts: "++id, status, scheduledAt", targets: "++id, postId, platform, status", media: "++id, postId" });
  }
}
export const db = new TeslaDB();
