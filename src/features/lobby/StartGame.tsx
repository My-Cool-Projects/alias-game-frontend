import { useMutation } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { useConnection } from '../../shared/socket/connection.ts';
import { sendEvent } from '../../shared/socket/game-socket.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { TEAM_MIN_PLAYERS, TEAMS, type Room } from './rooms-api.ts';

const hasFullTeams = ({ players }: Room) =>
  players.every(({ teamNo }) => teamNo !== null) &&
  TEAMS.every((team) => players.filter(({ teamNo }) => teamNo === team).length >= TEAM_MIN_PLAYERS);

interface StartGameProps {
  room: Room;
  /** Waits until the settings are saved. False: they are not, and the game must not start. */
  settle: () => Promise<boolean>;
}

export function StartGame({ room, settle }: StartGameProps) {
  const { t } = useTranslation();
  const id = useId();
  const isMaintenance = useConnection((connection) => connection.isMaintenance);
  // The game comes with the room as `room:state`.
  const start = useMutation({
    mutationFn: async () => {
      if (await settle()) await sendEvent('game:start', { code: room.code });
    },
  });
  const isOff = start.isPending || isMaintenance || !hasFullTeams(room);

  return (
    <>
      <FormError error={start.error} />
      <button
        type="button"
        aria-disabled={isOff}
        aria-describedby={id}
        onClick={() => {
          if (!isOff) start.mutate();
        }}
        className={`${buttonStyles()} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
      >
        {t('lobby.host.start')}
      </button>
      <p id={id}>{t(isMaintenance ? 'lobby.host.startLater' : 'lobby.host.startRule')}</p>
    </>
  );
}
