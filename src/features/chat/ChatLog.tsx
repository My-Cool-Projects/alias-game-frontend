import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { WallMessage } from '../../shared/ui/WallMessage.tsx';
import { useChat } from './chat-store.ts';

/** How far from the end still counts as reading the newest messages, in px. */
const NEAR_END = 60;

/** The chat painted on the wall. It follows new messages unless the player scrolled up. */
export function ChatLog({ code, height = 'max-h-88' }: { code: string; height?: string }) {
  const { t } = useTranslation();
  const { messages, names } = useChat();
  const shown = useChat((state) => state.code) === code ? messages : [];

  const box = useRef<HTMLUListElement>(null);
  const isAtEnd = useRef(true);
  useLayoutEffect(() => {
    if (box.current && isAtEnd.current) box.current.scrollTop = box.current.scrollHeight;
  }, [shown.length]);

  return (
    <div role="log" aria-label={t('chat.title')}>
      <ul
        ref={box}
        onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
          isAtEnd.current = scrollHeight - scrollTop - clientHeight < NEAR_END;
        }}
        className={`flex flex-col gap-1.5 overflow-x-hidden overflow-y-auto py-1.5 ${height}`}
      >
        {shown.map(({ id, userId, kind, text }) => (
          <WallMessage
            key={id}
            // Its place may change when an older one comes later; its id does not.
            index={Number(id)}
            tone={kind === 'explanation' ? 'hint' : 'plain'}
            author={names[userId] ?? t('chat.unknownAuthor')}
            text={text}
          />
        ))}
      </ul>
    </div>
  );
}
