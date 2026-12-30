import type { ReactNode } from 'react';

import { PaintedText } from '../shared/ui/PaintedText.tsx';

interface MessagePageProps {
  headline: string;
  text: string;
  /** What the player can do next: a button. */
  children: ReactNode;
}

export function MessagePage({ headline, text, children }: MessagePageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <PaintedText>{headline}</PaintedText>
      <p className="max-w-160 text-balance">{text}</p>
      {children}
    </div>
  );
}
