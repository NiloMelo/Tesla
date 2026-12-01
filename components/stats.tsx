"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";

export function Stats() {
  const [n, setN] = useState({ published: 0, scheduled: 0, draft: 0 });
  useEffect(() => {
    (async () => {
      try {
        const [published, scheduled, draft] = await Promise.all(
          (["published", "scheduled", "draft"] as const).map((s) => db.posts.where("status").equals(s).count())
        );
        setN({ published, scheduled, draft });
      } catch { /* armazenamento indisponível: mantém zeros */ }
    })();
  }, []);
  const box = "rounded-xl bg-white border border-line p-4";
  return (
    <section className="grid grid-cols-3 gap-3">
      <div className={box}><p className="text-3xl font-extrabold tabular-nums">{n.published}</p><p className="text-sm text-muted">Publicadas</p></div>
      <div className={box}><p className="text-3xl font-extrabold tabular-nums">{n.scheduled}</p><p className="text-sm text-muted">Agendadas</p></div>
      <Link href="/rascunhos" className={`${box} block hover:border-volt`}>
        <p className="text-3xl font-extrabold tabular-nums">{n.draft}</p>
        <p className="text-sm text-volt font-semibold">Rascunhos ›</p>
      </Link>
    </section>
  );
}
