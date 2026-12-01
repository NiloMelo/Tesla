// Banco local no aparelho (IndexedDB). Nada sai do celular/computador.
// Etapa 3: tokens das redes serão criptografados com WebCrypto (chave não exportável) antes de salvar.
import Dexie, { type Table } from "dexie";
import type { PlatformId } from "./platforms";

export interface Account { id?: number; platform: PlatformId; externalId: string; displayName: string; accessTokenEnc: string; refreshTokenEnc?: string; expiresAt?: number; scopes: string; status: "connected" | "expired" | "error"; }
export interface EditorState {
  base: { caption: string; tagsRaw: string }; sel: PlatformId[];
  custom: Partial<Record<PlatformId, { title: string; caption: string; tagsRaw: string }>>;
  fmt: Record<PlatformId, string>; pos: Record<string, { zoom: number; x: number; y: number }>;
  aud: "all" | "close_friends"; tab: PlatformId;
}
export interface Post { id?: number; status: "draft" | "scheduled" | "published" | "failed"; scheduledAt?: number; createdAt: number; updatedAt?: number; editor?: EditorState; }
export interface PostTarget { id?: number; postId: number; platform: PlatformId; format?: string; title?: string; audience?: "all" | "close_friends"; caption: string; hashtags: string; status: string; crops?: { zoom: number; x: number; y: number }[]; error?: string; externalUrl?: string; publishedAt?: number; }
export interface Media { id?: number; postId: number; itemId?: string; name?: string; platform?: PlatformId; kind: "image" | "video"; blob: Blob; width?: number; height?: number; }

class TeslaDB extends Dexie {
  accounts!: Table<Account, number>; posts!: Table<Post, number>; targets!: Table<PostTarget, number>; media!: Table<Media, number>;
  constructor() {
    super("tesla");
    this.version(1).stores({ accounts: "++id, platform", posts: "++id, status, scheduledAt", targets: "++id, postId, platform, status", media: "++id, postId" });
  }
}
export const db = new TeslaDB();

export async function deleteDraft(id: number) {
  await db.transaction("rw", db.posts, db.targets, db.media, async () => {
    await db.targets.where("postId").equals(id).delete();
    await db.media.where("postId").equals(id).delete();
    await db.posts.delete(id);
  });
}
