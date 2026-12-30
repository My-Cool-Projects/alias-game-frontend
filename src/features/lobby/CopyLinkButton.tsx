import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { roomPath } from '../../app/paths.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';

const COPIED_MS = 2_000;

export function CopyLinkButton({ code }: { code: string }) {
  const { t } = useTranslation();
  const link = location.origin + roomPath(code);
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  useEffect(() => {
    if (result !== 'copied') return;
    const timer = setTimeout(() => setResult(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult('copied');
    } catch {
      // The browser forbids it: show the link to copy by hand.
      setResult('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        className={buttonStyles({ variant: 'light' })}
      >
        {t('lobby.room.copyLink')}
      </button>
      <p aria-live="polite" className="relative z-2 font-bold wrap-anywhere empty:hidden">
        {result === 'copied' && t('lobby.room.copied')}
        {result === 'failed' && link}
      </p>
    </>
  );
}
