import { useTranslation } from 'react-i18next';

import { Panel } from '../../shared/ui/Panel.tsx';
import type { Room } from './rooms-api.ts';
import { languageName, useThemeTitle } from './use-room-text.ts';

export function RoomSettings({ room, note }: { room: Room; note?: string }) {
  const { t } = useTranslation();
  const themeTitle = useThemeTitle();
  const settings = [
    [t('lobby.create.language'), languageName(room.language)],
    [t('lobby.create.theme'), themeTitle(room.theme)],
    [t('lobby.create.roundTime'), t('lobby.seconds', { count: room.roundSeconds })],
    [t('lobby.create.targetScore'), room.targetScore],
  ];
  return (
    <Panel title={t('lobby.room.settings')}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
        {settings.map(([name, value]) => (
          <div key={name} className="contents">
            <dt>{name}</dt>
            <dd className="font-bold wrap-anywhere text-chalk">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p>{note}</p>}
    </Panel>
  );
}
