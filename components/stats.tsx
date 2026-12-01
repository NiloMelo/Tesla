"use client";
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
  const items = [["Publicadas", n.published], ["Agendadas", n.scheduled], ["Rascunhos", n.draft]] as const;
  return (
    <section className="grid grid-cols-3 gap-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-white border border-line p-4">
          <p className="text-3xl font-extrabold tabular-nums">{value}</p>
          <p className="text-sm text-muted">{label}</p>
        </div>
      ))}
    </section>
  );
}
