export function Soon({ title, stage, text }: { title: string; stage: string; text: string }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-6">
        <p className="font-semibold">Disponível na {stage}</p>
        <p className="mt-1 text-sm text-muted max-w-prose">{text}</p>
      </div>
    </div>
  );
}
