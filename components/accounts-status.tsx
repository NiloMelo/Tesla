"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import { PLATFORMS } from "@/lib/platforms";

export function AccountsStatus() {
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    db.accounts.toArray().then((a) => setNames(Object.fromEntries(a.map((x) => [x.platform, x.displayName])))).catch(() => {});
  }, []);
  return (
    <ul className="divide-y divide-line rounded-xl bg-white border border-line">
      {PLATFORMS.map((p) => (
        <li key={p.id} className="flex items-center gap-3 p-4">
          <span className="size-3 rounded-full" style={{ background: p.color }} aria-hidden />
          <span className="font-semibold flex-1">{p.name}</span>
          <span className="text-sm text-muted">{names[p.id] ?? "Não conectada"}</span>
          <Link href="/contas" className="text-sm font-bold text-volt">{names[p.id] ? "Gerenciar" : "Conectar"}</Link>
        </li>
      ))}
    </ul>
  );
}
