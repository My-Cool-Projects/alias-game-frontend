import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { PageFrame } from '../../app/PageFrame.tsx';
import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { useChat } from '../chat/chat-store.ts';
import type { Room } from '../lobby/rooms-api.ts';
import { useLeaveRoom } from '../lobby/use-leave-room.ts';
import { useThemeTitle } from '../lobby/use-room-text.ts';
import type { GameEnded, GameState, TeamScore } from './game-api.ts';
import { closeResults, useGame } from './game-store.ts';
import { RoundSummary, SummaryHeader } from './RoundSummary.tsx';
import { TeamPlates } from './TeamScores.tsx';

interface GameEndProps {
  ended: GameEnded & { game: GameState };
  room: Room;
  myId: string;
}

/**
 * How the game ended, after the summary of its last round. The room is a lobby again already: the
 * player goes there when they have read this.
 */
export function GameEnd({ ended, room, myId }: GameEndProps) {
  const { t } = useTranslation();
  const summary = useGame((state) => state.summary);
  const names = useChat((state) => state.names);
  const themeTitle = useThemeTitle();
  const leave = useLeaveRoom(room.code);
  // The host may change the settings of the lobby meanwhile.
  const [played] = useState(room);

  const { reason, winnerTeam, teams, game } = ended;
  const isCounted = reason === 'score' || reason === 'noWords';
  const myTeam = game.players.find(({ userId }) => userId === myId)?.teamNo;
  const outcomeOf = (teamNo: TeamScore['teamNo'] | undefined) => {
    if (!isCounted) return 'stopped';
    if (winnerTeam === null) return 'draw';
    return teamNo === winnerTeam ? 'won' : 'lost';
  };
  const plates = (
    <TeamPlates teams={teams} noteOf={(teamNo) => t(`game.outcomes.${outcomeOf(teamNo)}`)} />
  );

  if (summary) {
    return (
      <PageFrame
        header={
          <>
            {plates}
            <SummaryHeader summary={summary} />
          </>
        }
      >
        <RoundSummary
          summary={summary}
          teams={teams}
          rules={played.rules}
          next={t(reason === 'noWords' ? 'game.noWordsLeft' : 'game.overAfterRound')}
        />
      </PageFrame>
    );
  }

  const winners = game.players
    .filter(({ teamNo }) => teamNo === winnerTeam)
    .map(({ userId }) => names[userId] ?? t('chat.unknownAuthor'))
    .join(', ');
  return (
    <PageFrame
      header={
        <>
          {plates}
          <header className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[1.2rem] leading-tight font-extrabold">{t('game.over')}</h1>
              <p>{t('game.theme', { title: themeTitle(played.theme) })}</p>
            </div>
            <button
              type="button"
              aria-disabled={leave.isPending}
              onClick={leave.leave}
              className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
            >
              {t('lobby.room.leave')}
            </button>
          </header>
        </>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <FormError error={leave.error} />
        <div className="@container flex w-full justify-center">
          <PaintedText as="p" fit>
            {t(`game.titles.${outcomeOf(myTeam)}`)}
          </PaintedText>
        </div>
        <p className="wall-text text-[4.4rem] leading-none">
          {teams.map(({ score }) => score).join(' : ')}
        </p>
        <p className="wrap-anywhere">
          {winnerTeam === null
            ? t(`game.endings.${reason}`)
            : t('game.winners', { number: winnerTeam, players: winners })}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={closeResults} className={buttonStyles()}>
            {t('game.toLobby')}
          </button>
          <ButtonLink to={PATHS.profile} variant="light">
            {t('game.myStats')}
          </ButtonLink>
        </div>
      </div>
    </PageFrame>
  );
}
