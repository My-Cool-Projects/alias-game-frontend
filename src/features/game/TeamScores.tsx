import { useTranslation } from 'react-i18next';

import { TEAM_COLORS } from '../lobby/team-colors.ts';
import type { GameState, TeamScore } from './game-api.ts';

interface TeamPlatesProps {
  teams: TeamScore[];
  noteOf: (teamNo: TeamScore['teamNo']) => string;
}

/** Under the game, or over it on phones. */
export function TeamPlates({ teams, noteOf }: TeamPlatesProps) {
  const { t } = useTranslation();
  return (
    <section aria-label={t('game.score')} className="grid grid-cols-2 gap-2 md:order-last md:gap-4">
      {teams.map(({ teamNo, score }) => (
        <div
          key={teamNo}
          className={`relative z-2 flex min-w-0 items-center gap-2 rounded-[1.4rem] bg-linear-100 px-3 py-2 leading-tight text-chalk even:flex-row-reverse even:text-right md:gap-4 md:px-5 md:py-3 ${TEAM_COLORS[teamNo]}`}
        >
          <p className="wall-text text-[2.2rem] leading-none md:text-[2.8rem]">{score}</p>
          <div className="min-w-0">
            <h2 className="font-extrabold">{t('lobby.team', { number: teamNo })}</h2>
            <p className="text-[0.9rem] wrap-anywhere md:text-[1rem]">{noteOf(teamNo)}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

interface TeamScoresProps {
  game: GameState;
  myId: string;
  explainer: string;
}

export function TeamScores({ game, myId, explainer }: TeamScoresProps) {
  const { t } = useTranslation();
  const myTeam = game.players.find(({ userId }) => userId === myId)?.teamNo;
  const isMyTurn = game.round?.teamNo === myTeam;

  const noteOf = (teamNo: number) => {
    if (teamNo === game.round?.teamNo) {
      return isMyTurn ? t('game.yourTurn') : t('game.explains', { nickname: explainer });
    }
    return teamNo === myTeam ? t('game.yourTeam') : t('game.waiting');
  };

  return <TeamPlates teams={game.teams} noteOf={noteOf} />;
}
