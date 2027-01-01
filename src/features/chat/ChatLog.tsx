import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { WallMessage } from '../../shared/ui/WallMessage.tsx';
import { useChat } from './chat-store.ts';

/** How far from the end still counts as reading the newest messages, in px. */
const NEAR_END = 60;

interface ChatLogProps {
  code: string;
  height?: string;
  /** What a right answer brings to the team. */
  guessPoints?: number;
}

/** The chat painted on the wall. It follows new messages unless the player scrolled up. */
export function ChatLog({ code, height = 'max-h-88', guessPoints = 0 }: ChatLogProps) {
  const { t } = useTranslation();
  const { messages, guessed, names } = useChat();
  const shown = useChat((state) => state.code) === code ? messages : [];

  const box = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);
  useLayoutEffect(() => {
    if (box.current && isAtEnd.current) box.current.scrollTop = box.current.scrollHeight;
  }, [shown.length, guessed.length, height]);

  return (
    <div
      ref={box}
      role="log"
      aria-label={t('chat.title')}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Safari scrolls it by the keyboard only so.
      tabIndex={0}
      onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
        isAtEnd.current = scrollHeight - scrollTop - clientHeight < NEAR_END;
      }}
      className={`overflow-x-hidden overflow-y-auto ${height}`}
    >
      <ul className="flex flex-col gap-1.5 py-1.5">
        {shown.map(({ id, userId, kind, text }) => {
          const isRight = guessed.includes(id);
          return (
            <WallMessage
              key={id}
              // Its place may change when an older one comes later; its id does not.
              index={Number(id)}
              tone={isRight ? 'guessed' : kind === 'explanation' ? 'hint' : 'plain'}
              author={names[userId] ?? t('chat.unknownAuthor')}
              text={isRight ? `${text} +${guessPoints}` : text}
            />
          );
        })}
      </ul>
    </div>
  );
}
