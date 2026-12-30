import { Notice } from '../ui/Notice.tsx';
import { useErrorText } from './use-error-text.ts';

/** Why the request failed. The alert region is always there, so screen readers announce changes. */
export function FormError({ error }: { error: Error | null }) {
  const { requestError } = useErrorText();
  return (
    <div role="alert" className="empty:hidden">
      {error && <Notice tone="error">{requestError(error)}</Notice>}
    </div>
  );
}
