"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { InstallButton } from "@/components/install-button";
import { LayoutDashboard, PenSquare, CalendarDays, History, Link2, Zap } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Painel", Icon: LayoutDashboard },
  { href: "/criar", label: "Criar", Icon: PenSquare },
  { href: "/calendario", label: "Calendário", Icon: CalendarDays },
  { href: "/historico", label: "Histórico", Icon: History },
  { href: "/contas", label: "Contas", Icon: Link2 },
];

export function Nav() {
  const path = usePathname();
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 flex-col bg-ink text-white p-5">
        <div className="flex items-center gap-2 mb-8">
          <span className="grid place-items-center size-9 rounded-lg bg-coil text-ink"><Zap size={20} strokeWidth={2.5} /></span>
          <span className="text-xl font-extrabold tracking-tight">TESLA</span>
        </div>
        <nav className="flex flex-col gap-1">
          {ITEMS.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${active(href) ? "bg-volt text-white" : "text-white/70 hover:bg-white/10"}`}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto"><InstallButton /></div>
      </aside>
      <InstallButton mobile />
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-10 flex bg-ink text-white pb-[env(safe-area-inset-bottom)]">
        {ITEMS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active(href) ? "text-coil" : "text-white/60"}`}>
            <Icon size={20} /> {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
