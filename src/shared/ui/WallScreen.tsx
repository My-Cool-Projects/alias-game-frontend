import type { ReactNode } from 'react';

import { PaintedText } from './PaintedText.tsx';
import { WallWords, type WallWordsSet } from './WallWords.tsx';

interface WallScreenProps {
  headline: string;
  words?: WallWordsSet;
  /** One or more panels, in a column beside the headline or, on phones, below it. */
  children: ReactNode;
}

/** The common look of the pages outside a room: a painted headline and a column of panels. */
export function WallScreen({ headline, words = 'day', children }: WallScreenProps) {
  return (
    <div className="grid flex-1 content-start items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:content-center md:gap-10">
      <div className="flex min-w-0 flex-col items-start gap-10">
        <PaintedText>{headline}</PaintedText>
        <WallWords set={words} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </div>
  );
}
