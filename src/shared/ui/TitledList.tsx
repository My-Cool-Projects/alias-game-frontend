import { Panel } from './Panel.tsx';

/** A card with a list of short paragraphs, for the pages that are mostly text. */
export function TitledList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <Panel title={title}>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Panel>
  );
}
