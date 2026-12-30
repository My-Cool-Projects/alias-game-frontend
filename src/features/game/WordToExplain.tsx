import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { skipWord, type SecretWord } from './game-api.ts';

interface WordToExplainProps {
  word: SecretWord;
  skipsLeft: number;
  skipPenalty: number;
}

export function WordToExplain({ word, skipsLeft, skipPenalty }: WordToExplainProps) {
  const { t } = useTranslation();
  // The next word comes as `word:assigned`.
  const skip = useMutation({ mutationFn: skipWord });
  const isOff = skip.isPending || skipsLeft <= 0;
  return (
    <>
      <div aria-live="assertive" className="@container flex w-full justify-center">
        <PaintedText as="p" fit>
          {word.text}
        </PaintedText>
      </div>
      <button
        type="button"
        aria-disabled={isOff}
        onClick={() => {
          if (!isOff) skip.mutate(word);
        }}
        className={`${buttonStyles({ variant: 'light' })} aria-disabled:opacity-60`}
      >
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="size-5 flex-none fill-none stroke-current stroke-[2.2]"
        >
          <path d="M4 4.5v11l8-5.5zM16 4.5v11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {skipsLeft > 0
          ? t('game.skip', { penalty: skipPenalty, left: skipsLeft })
          : t('game.noSkips')}
      </button>
      {/* An error is about the word it was sent for. */}
      <FormError error={skip.variables === word ? skip.error : null} />
    </>
  );
}
