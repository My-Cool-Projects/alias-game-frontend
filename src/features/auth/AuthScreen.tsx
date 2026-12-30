import type { ReactNode } from 'react';

import { Panel } from '../../shared/ui/Panel.tsx';
import { WallScreen } from '../../shared/ui/WallScreen.tsx';
import type { WallWordsSet } from '../../shared/ui/WallWords.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';

interface AuthScreenProps {
  headline: string;
  title: string;
  words?: WallWordsSet;
  children: ReactNode;
}

/** The common look of the account pages: a painted headline and one card. */
export function AuthScreen({ headline, title, words, children }: AuthScreenProps) {
  useDocumentTitle(`${title}: Alias`);
  return (
    <WallScreen headline={headline} words={words}>
      <Panel title={title}>{children}</Panel>
    </WallScreen>
  );
}
