import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { useLeaveRoom } from '../lobby/use-leave-room.ts';

/** Not offered during a round, where a slip of the finger would cost the team a player. */
export function LeaveGame({ code }: { code: string }) {
  const { t } = useTranslation();
  const leave = useLeaveRoom(code);
  return (
    <>
      <FormError error={leave.error} />
      <button
        type="button"
        aria-disabled={leave.isPending}
        onClick={leave.leave}
        className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
      >
        {t('game.leave')}
      </button>
    </>
  );
}
