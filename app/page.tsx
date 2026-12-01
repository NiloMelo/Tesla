import Link from "next/link";
import { PenSquare } from "lucide-react";
import { AccountsStatus } from "@/components/accounts-status";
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
        <AccountsStatus />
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
