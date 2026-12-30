import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { NotFoundPage } from '../../app/NotFoundPage.tsx';
import { PATHS } from '../../app/paths.ts';
import { ApiError } from '../../shared/api/api-error.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { queryClient } from '../../shared/query-client.ts';
import { useProfile } from '../../shared/session/use-profile.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { LoadState } from '../../shared/LoadState.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { rememberEntered, rememberLeft, roomQuery } from './room-queries.ts';
import { joinRoom, leaveRoom, type Room } from './rooms-api.ts';
import { languageName, useThemeTitle } from './use-room-text.ts';

const isMissing = (error: Error | null) =>
  error instanceof ApiError && (error.status === 404 || error.code === 'VALIDATION_FAILED');

/** The room as it was when the page opened. The live lobby over the socket replaces this page. */
export function RoomPage() {
  const { t } = useTranslation();
  const code = useParams()['code']!.toUpperCase();
  useDocumentTitle(`${t('lobby.room.title', { code })}: Alias`);
  const room = useQuery(roomQuery(code));

  if (isMissing(room.error)) return <NotFoundPage />;
  return (
    <div className="grid flex-1 content-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:content-center md:items-center md:gap-10">
      <div className="min-w-0">
        <p className="font-bold">{t('lobby.room.code')}</p>
        <h1 className="wall-text text-[length:calc(var(--paint)*0.85)] leading-none wrap-anywhere text-sun">
          {code}
        </h1>
        <p className="mt-4 max-w-120">{t('lobby.room.invite')}</p>
      </div>
      {room.data ? (
        <RoomPanel room={room.data} />
      ) : (
        <Panel title={t('lobby.room.title', { code })}>
          <LoadState
            error={room.error}
            loading={t('lobby.room.loading')}
            retry={() => void room.refetch()}
          />
        </Panel>
      )}
    </div>
  );
}

function RoomPanel({ room }: { room: Room }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const themeTitle = useThemeTitle();
  const profile = useProfile();
  const isPlayer = room.players.some(({ userId }) => userId === profile.data?.id);

  const join = useMutation({ mutationFn: () => joinRoom(room.code), onSuccess: rememberEntered });
  const leave = useMutation({
    mutationFn: async () => {
      try {
        await leaveRoom(room.code);
      } catch (error) {
        // Out of the room already: removed by the host, or the room is closed.
        const isOut =
          error instanceof ApiError && ['NOT_IN_ROOM', 'ROOM_NOT_FOUND'].includes(error.code);
        if (!isOut) throw error;
      }
    },
    onSuccess: async () => {
      rememberLeft();
      await navigate(PATHS.home);
      // Not before this page is gone: it would ask for the room again.
      queryClient.removeQueries({ queryKey: roomQuery(room.code).queryKey });
    },
  });
  const action = isPlayer ? leave : join;

  const settings = [
    [t('lobby.create.language'), languageName(room.language)],
    [t('lobby.create.theme'), themeTitle(room.theme)],
    [t('lobby.create.roundTime'), t('lobby.seconds', { count: room.roundSeconds })],
    [t('lobby.create.targetScore'), room.targetScore],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Panel title={t('lobby.room.settings')}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
          {settings.map(([name, value]) => (
            <div key={name} className="contents">
              <dt>{name}</dt>
              <dd className="font-bold wrap-anywhere text-chalk">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title={t('lobby.room.players')}>
        <ul className="flex flex-col gap-1.5">
          {room.players.map(({ userId, nickname }) => (
            <li key={userId}>
              {[
                <b key="name" className="wrap-anywhere text-chalk">
                  {nickname}
                </b>,
                userId === room.hostId && `, ${t('lobby.room.host')}`,
                userId === profile.data?.id && `, ${t('lobby.room.you')}`,
              ]}
            </li>
          ))}
        </ul>
        <FormError error={action.error ?? profile.error} />
        {profile.data && (
          <button
            type="button"
            aria-disabled={action.isPending}
            onClick={() => {
              if (!action.isPending) action.mutate();
            }}
            className={`${buttonStyles({ variant: isPlayer ? 'outline' : 'primary' })} aria-disabled:opacity-60`}
          >
            {t(isPlayer ? 'lobby.room.leave' : 'home.join')}
          </button>
        )}
      </Panel>
    </div>
  );
}
