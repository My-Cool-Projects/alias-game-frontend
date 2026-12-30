import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { Notice } from '../../shared/ui/Notice.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { useRemoved } from './removed.ts';
import { rememberEntered } from './room-queries.ts';
import { RoomCode } from './RoomCode.tsx';
import { joinRoom, type Room } from './rooms-api.ts';
import { RoomSettings } from './RoomSettings.tsx';

/** A room seen from outside, e.g. by its link: what is played there and with whom. */
export function RoomInvitation({ room }: { room: Room }) {
  const { t } = useTranslation();
  const join = useMutation({ mutationFn: () => joinRoom(room.code), onSuccess: rememberEntered });
  const isRemoved = useRemoved(({ from }) => from) === room.code;
  return (
    <div className="grid flex-1 content-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:content-center md:items-center md:gap-10">
      <RoomCode code={room.code} />
      <div className="flex min-w-0 flex-col gap-4">
        <div aria-live="polite" className="relative z-2 empty:hidden">
          {isRemoved && <Notice tone="warning">{t('lobby.room.removed')}</Notice>}
        </div>
        <RoomSettings room={room} />
        <Panel title={t('lobby.room.players')}>
          <p className="wrap-anywhere">{room.players.map(({ nickname }) => nickname).join(', ')}</p>
          <FormError error={join.error} />
          <button
            type="button"
            aria-disabled={join.isPending}
            onClick={() => {
              if (!join.isPending) join.mutate();
            }}
            className={`${buttonStyles()} aria-disabled:opacity-60`}
          >
            {t('home.join')}
          </button>
        </Panel>
      </div>
    </div>
  );
}
