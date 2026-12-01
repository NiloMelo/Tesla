"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallButton({ mobile = false }: { mobile?: boolean }) {
  const [ev, setEv] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setEv(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed) return null;

  async function click() {
    if (ev) { await ev.prompt(); await ev.userChoice; setEv(null); } else setHelp((h) => !h);
  }

  const steps = ios
    ? "No Safari: toque em Compartilhar e depois em “Adicionar à Tela de Início”."
    : "Abra o menu do navegador (três pontinhos) e escolha “Instalar app”. No Edge: Aplicativos > Instalar este site como um aplicativo.";

  return (
    <div className={mobile ? "md:hidden fixed left-3 z-20 bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : "relative"}>
      {help && (
        <div role="status" className="absolute bottom-full mb-2 left-0 w-60 rounded-lg bg-white text-ink border border-line p-3 text-xs shadow-lg">
          {steps}
        </div>
      )}
      <button onClick={click} className="flex items-center gap-2 rounded-lg bg-coil px-3 py-2.5 text-sm font-bold text-ink shadow hover:brightness-95">
        <Download size={16} /> Instalar app
      </button>
    </div>
  );
}
