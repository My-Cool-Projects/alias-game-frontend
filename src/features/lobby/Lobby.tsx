import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { PageFrame } from '../../app/PageFrame.tsx';
import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { queryClient } from '../../shared/query-client.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { ChatForm } from '../chat/ChatForm.tsx';
import { ChatLog } from '../chat/ChatLog.tsx';
import { CopyLinkButton } from './CopyLinkButton.tsx';
import { HostPanel } from './HostPanel.tsx';
import { rememberLeft, roomQuery } from './room-queries.ts';
import { RoomCode } from './RoomCode.tsx';
import { leaveRoom, type Room } from './rooms-api.ts';
import { RoomSettings } from './RoomSettings.tsx';
import { Teams } from './Teams.tsx';

/** The room of the player before the game: teams, settings and the chat. */
export function Lobby({ room, myId }: { room: Room; myId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { code } = room;
  const isLobby = room.status === 'lobby';
  const leave = useMutation({
    mutationFn: () => leaveRoom(code),
    onSuccess: async () => {
      rememberLeft();
      await navigate(PATHS.home);
      // Not before this page is gone: it would ask for the room again.
      queryClient.removeQueries({ queryKey: roomQuery(code).queryKey });
    },
  });

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <RoomCode code={code} />
      <div className="flex flex-wrap items-center gap-2.5">
        <CopyLinkButton code={code} />
        <button
          type="button"
          aria-disabled={leave.isPending}
          onClick={() => {
            if (!leave.isPending) leave.mutate();
          }}
          className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
        >
          {t('lobby.room.leave')}
        </button>
      </div>
    </header>
  );

  return (
    <PageFrame header={header}>
      <div className="relative z-2">
        <FormError error={leave.error} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4">
          <Teams room={room} myId={myId} />
          <ChatLog code={code} />
          <ChatForm code={code} />
        </div>
        {isLobby && room.hostId === myId ? (
          <HostPanel room={room} />
        ) : (
          <RoomSettings
            room={room}
            note={t(isLobby ? 'lobby.room.waitForHost' : 'lobby.room.inGame')}
          />
        )}
      </div>
    </PageFrame>
  );
}
