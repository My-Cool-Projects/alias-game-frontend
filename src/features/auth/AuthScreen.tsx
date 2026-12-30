import type { ReactNode } from 'react';

import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { WallWords, type WallWordsSet } from '../../shared/ui/WallWords.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';

interface AuthScreenProps {
  headline: string;
  title: string;
  words?: WallWordsSet;
  children: ReactNode;
}

/** The common look of the account pages: a painted headline and one card. */
export function AuthScreen({ headline, title, words = 'day', children }: AuthScreenProps) {
  useDocumentTitle(`${title}: Alias`);
  return (
    <div className="grid flex-1 content-start items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:content-center md:gap-10">
      <div className="flex min-w-0 flex-col items-start gap-10">
        <PaintedText>{headline}</PaintedText>
        <WallWords set={words} />
      </div>
      <Panel title={title}>{children}</Panel>
    </div>
  );
}
