import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { sendEvent } from '../../shared/socket/game-socket.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { PlayerList } from './PlayerList.tsx';
import type { HostAction } from './PlayerMenu.tsx';
import { TEAM_MAX_PLAYERS, TEAMS, type Room, type TeamNumber } from './rooms-api.ts';

const COLORS: Record<TeamNumber, string> = {
  1: 'from-ink to-violet',
  2: 'from-plum to-rose',
};

type Action = { event: 'team:join'; teamNo: TeamNumber } | { event: HostAction; userId: string };

export function Teams({ room, myId }: { room: Room; myId: string }) {
  const { t } = useTranslation();
  // The room comes back changed as `room:state`.
  const act = useMutation({
    mutationFn: ({ event, ...payload }: Action) =>
      sendEvent(event, { code: room.code, ...payload }),
  });
  const onHostAction = (event: HostAction, userId: string) => act.mutate({ event, userId });
  const withoutTeam = room.players.filter(({ teamNo }) => teamNo === null);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {TEAMS.map((teamNo) => {
          const players = room.players.filter((player) => player.teamNo === teamNo);
          const isMine = players.some(({ userId }) => userId === myId);
          const canMove = !isMine && room.status === 'lobby';
          const isFull = players.length >= TEAM_MAX_PLAYERS;
          return (
            <section
              key={teamNo}
              aria-labelledby={`team-${teamNo}`}
              className={`relative z-2 flex min-w-0 flex-col gap-3 rounded-3xl bg-linear-100 p-4.5 text-chalk ${COLORS[teamNo]}`}
            >
              <div className="flex justify-between gap-2">
                <h2 id={`team-${teamNo}`} className="text-[1.2rem] leading-tight font-extrabold">
                  {t('lobby.team', { number: teamNo })}
                </h2>
                <p className="font-bold">
                  {t('lobby.teamSize', { size: players.length, max: TEAM_MAX_PLAYERS })}
                </p>
              </div>
              <PlayerList room={room} players={players} myId={myId} onHostAction={onHostAction} />
              {isMine && <p>{t('lobby.myTeam')}</p>}
              {canMove && isFull && <p>{t('errors.TEAM_FULL')}</p>}
              {canMove && !isFull && (
                <button
                  type="button"
                  aria-label={t('lobby.joinTeam', { number: teamNo })}
                  aria-disabled={act.isPending}
                  onClick={() => {
                    if (!act.isPending) act.mutate({ event: 'team:join', teamNo });
                  }}
                  className={`${buttonStyles({ variant: 'light' })} aria-disabled:opacity-60`}
                >
                  {t('lobby.joinTeamShort')}
                </button>
              )}
            </section>
          );
        })}
      </div>
      <div className="relative z-2">
        <FormError error={act.error} />
      </div>
      {withoutTeam.length > 0 && (
        <section
          aria-labelledby="no-team"
          className="relative z-2 flex flex-col gap-2.5 rounded-3xl bg-panel p-4.5 text-chalk-dim"
        >
          <h2 id="no-team" className="text-[1.1rem] leading-tight font-extrabold text-chalk">
            {t('lobby.noTeam')}
          </h2>
          <PlayerList room={room} players={withoutTeam} myId={myId} onHostAction={onHostAction} />
        </section>
      )}
    </>
  );
}
