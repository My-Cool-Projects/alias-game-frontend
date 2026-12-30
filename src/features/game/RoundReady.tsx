import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import type { Room } from '../lobby/rooms-api.ts';
import { startRound } from './game-api.ts';
import { LeaveGame } from './LeaveGame.tsx';

interface RoundReadyProps {
  room: Room;
  explainer: string;
  /** The player is the explainer. */
  isMine: boolean;
  /** The team of the player guesses. */
  isMyTurn: boolean;
}

/** Before a round: its explainer starts it when they are ready. */
export function RoundReady({ room, explainer, isMine, isMyTurn }: RoundReadyProps) {
  const { t } = useTranslation();
  // The round comes as `game:state`.
  const start = useMutation({ mutationFn: () => startRound(room.code) });

  if (!isMine) {
    return (
      <>
        <PaintedText as="p">{t('game.getReady')}</PaintedText>
        <p>
          {t('game.startsSoon', { nickname: explainer })}{' '}
          {t(isMyTurn ? 'game.youGuess' : 'game.othersGuess')}
        </p>
        <LeaveGame code={room.code} />
      </>
    );
  }
  return (
    <>
      <PaintedText as="p">{t('game.yourTurn')}</PaintedText>
      <p>{t('game.youExplain', { seconds: room.roundSeconds })}</p>
      <FormError error={start.error} />
      <button
        type="button"
        aria-disabled={start.isPending}
        onClick={() => {
          if (!start.isPending) start.mutate();
        }}
        className={`${buttonStyles({ size: 'lg' })} aria-disabled:opacity-60`}
      >
        {t('game.start')}
      </button>
      <LeaveGame code={room.code} />
    </>
  );
}
