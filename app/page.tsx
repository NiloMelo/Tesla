import Link from "next/link";
import { PenSquare } from "lucide-react";
import { Stats } from "@/components/stats";
import { PLATFORMS } from "@/lib/platforms";


export default function Dashboard() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">Painel</h1>
        <Link href="/criar" className="inline-flex items-center gap-2 rounded-lg bg-volt px-4 py-2.5 text-sm font-bold text-white hover:bg-volt/90">
          <PenSquare size={16} /> Nova publicação
        </Link>
      </div>

      <Stats />

      <section>
        <h2 className="font-bold mb-3">Contas conectadas</h2>
        <ul className="divide-y divide-line rounded-xl bg-white border border-line">
          {PLATFORMS.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-4">
              <span className="size-3 rounded-full" style={{ background: p.color }} aria-hidden />
              <span className="font-semibold flex-1">{p.name}</span>
              <span className="text-sm text-muted">Não conectada</span>
              <Link href="/contas" className="text-sm font-bold text-volt">Conectar</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-white border border-line p-4">
          <h2 className="font-bold">Notificações</h2>
          <p className="mt-2 text-sm text-muted">Nenhuma ainda. Erros e publicações concluídas aparecem aqui.</p>
        </div>
        <div className="rounded-xl bg-white border border-line p-4">
          <h2 className="font-bold">Últimas publicações</h2>
          <p className="mt-2 text-sm text-muted">Nada publicado. Crie a primeira em “Nova publicação”.</p>
        </div>
      </section>
    </div>
  );
}
