import { useTranslation } from 'react-i18next';

import { FormError } from './forms/FormError.tsx';
import { buttonStyles } from './ui/button-styles.ts';

interface LoadStateProps {
  error: Error | null;
  /** What is being loaded, for the time without an error. */
  loading: string;
  retry: () => void;
}

/** In place of data that is not there yet: it is loading, or it failed and can be asked again. */
export function LoadState({ error, loading, retry }: LoadStateProps) {
  const { t } = useTranslation();
  if (!error) return <p aria-live="polite">{loading}</p>;
  return (
    <>
      <FormError error={error} />
      <button type="button" onClick={retry} className={buttonStyles({ variant: 'outline' })}>
        {t('retry')}
      </button>
    </>
  );
}
