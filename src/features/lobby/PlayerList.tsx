import { useTranslation } from 'react-i18next';

import type { Player, Room } from './rooms-api.ts';

interface PlayerListProps {
  room: Room;
  players: Player[];
  /** The player who is looking. */
  myId: string;
}

export function PlayerList({ room, players, myId }: PlayerListProps) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-col gap-2">
      {players.map(({ userId, nickname, teamNo, online }) => {
        const notes = [
          userId === room.hostId && t('lobby.room.host'),
          userId === myId && t('lobby.room.you'),
          online === false && t('lobby.room.offline'),
          teamNo === null && t('lobby.room.choosing'),
        ].filter(Boolean);
        return (
          <li
            key={userId}
            className="flex min-h-11 items-center rounded-[0.8rem] bg-shade px-3.5 py-1.5"
          >
            <span className="min-w-0 wrap-anywhere">
              <b className="text-chalk">{nickname}</b>
              {notes.map((note) => `, ${note}`)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
