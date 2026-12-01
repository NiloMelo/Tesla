// Para adicionar uma rede nova: inclua uma entrada aqui e crie o provider em packages/providers (Etapa 3).
export const PLATFORMS = [
  { id: "instagram", name: "Instagram", color: "#C13584" },
  { id: "tiktok", name: "TikTok", color: "#111111" },
  { id: "youtube", name: "YouTube", color: "#E62117" },
] as const;
export type PlatformId = (typeof PLATFORMS)[number]["id"];
