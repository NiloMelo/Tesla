const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
/** App 100% estático: roda inteiro no aparelho, sem servidor próprio. */
export default { output: "export", trailingSlash: true, reactStrictMode: true, images: { unoptimized: true }, basePath: basePath || undefined };
