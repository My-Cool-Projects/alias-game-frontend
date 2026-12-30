import { Fragment } from 'react';

const SIZES = {
  full: 'text-[length:var(--paint)]',
  word: 'text-[length:calc(var(--paint)*0.85)]',
  section: 'text-[length:calc(var(--paint)*0.6)]',
};

/** Where paint drips from a letter, in em. Each letter drips once per text. */
const DRIPS: Record<string, { left: number; height: number; color: string }> = {
  д: { left: 0.09, height: 0.3, color: '#f0a552' },
  н: { left: 0.3, height: 0.2, color: '#ee7d68' },
  а: { left: 0.33, height: 0.36, color: '#ee7f66' },
  // Latin
  a: { left: 0.33, height: 0.36, color: '#ee7f66' },
};

interface PaintedTextProps {
  children: string;
  as?: 'h1' | 'h2' | 'p';
  size?: keyof typeof SIZES;
  drips?: boolean;
}

/** Text sprayed on the wall. It must be a direct part of the page, not of a panel: see Wall. */
export function PaintedText({
  children,
  as: Tag = 'h1',
  size = 'full',
  drips = true,
}: PaintedTextProps) {
  const letters = Array.from(children);
  return (
    <Tag
      className={`w-fit max-w-full -rotate-3 leading-[1.05] drop-shadow-[0.05em_0.05em_0_var(--color-ink)] ${SIZES[size]}`}
    >
      <span className="sr-only">{children}</span>
      <span aria-hidden className="wall-text paint-fill block px-[0.06em] pt-[0.12em]">
        {letters.map((letter, index) => {
          const key = letter.toLowerCase();
          const isFirst = letters.findIndex((other) => other.toLowerCase() === key) === index;
          const drip = drips && isFirst ? DRIPS[key] : undefined;
          if (!drip) return <Fragment key={index}>{letter}</Fragment>;
          return (
            <span key={index} className="relative">
              {letter}
              <span
                className="absolute top-[0.8em] w-[0.045em] rounded-full"
                style={{
                  left: `${drip.left}em`,
                  height: `${drip.height}em`,
                  background: drip.color,
                }}
              />
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
