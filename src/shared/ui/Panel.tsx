import type { ReactNode } from 'react';

/** A dark card on the wall, for the text that must be easy to read. */
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="relative z-2 flex min-w-0 flex-col gap-4 rounded-3xl bg-panel p-6 text-chalk-dim">
      <h2 className="text-[1.35rem] leading-tight font-extrabold text-chalk">{title}</h2>
      {children}
    </section>
  );
}
