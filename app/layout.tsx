import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { Nav } from "@/components/nav";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata: Metadata = { icons: { icon: `${base}/icon-192.png`, apple: `${base}/apple-icon.png` }, title: "TESLA", description: "Gerenciamento e publicação de redes sociais", manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.webmanifest` };
export const viewport: Viewport = { themeColor: "#12202B", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={manrope.variable}>
      <body className="font-sans">
        <SwRegister />
        <Nav />
        <main className="md:ml-60 px-4 py-6 md:px-10 md:py-10 pb-28 md:pb-10 max-w-5xl">{children}</main>
      </body>
    </html>
  );
}
