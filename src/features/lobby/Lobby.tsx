import { useTranslation } from 'react-i18next';

import { PageFrame } from '../../app/PageFrame.tsx';
import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { Notice } from '../../shared/ui/Notice.tsx';
import { ChatForm } from '../chat/ChatForm.tsx';
import { ChatLog } from '../chat/ChatLog.tsx';
import { useGame } from '../game/game-store.ts';
import { CopyLinkButton } from './CopyLinkButton.tsx';
import { HostPanel } from './HostPanel.tsx';
import { RoomCode } from './RoomCode.tsx';
import type { Room } from './rooms-api.ts';
import { RoomSettings } from './RoomSettings.tsx';
import { Teams } from './Teams.tsx';
import { useLeaveRoom } from './use-leave-room.ts';

/** The room of the player before the game: teams, settings and the chat. */
export function Lobby({ room, myId }: { room: Room; myId: string }) {
  const { t } = useTranslation();
  const { code } = room;
  const leave = useLeaveRoom(code);
  const isEndMissed = useGame((state) => state.isEndMissed);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <RoomCode code={code} />
      <div className="flex flex-wrap items-center gap-2.5">
        <CopyLinkButton code={code} />
        <button
          type="button"
          aria-disabled={leave.isPending}
          onClick={leave.leave}
          className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
        >
          {t('lobby.room.leave')}
        </button>
      </div>
    </header>
  );

  return (
    <PageFrame header={header}>
      <div aria-live="polite" className="relative z-2 flex flex-col gap-2.5 empty:hidden">
        {isEndMissed && <Notice>{t('game.endMissed')}</Notice>}
        <FormError error={leave.error} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4">
          <Teams room={room} myId={myId} />
          <ChatLog code={code} />
          <ChatForm code={code} />
        </div>
        {room.hostId === myId ? (
          <HostPanel room={room} />
        ) : (
          <RoomSettings room={room} note={t('lobby.room.waitForHost')} />
        )}
      </div>
    </PageFrame>
  );
}
