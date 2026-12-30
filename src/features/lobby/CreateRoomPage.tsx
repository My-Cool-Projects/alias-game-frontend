import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { LoadState } from '../../shared/LoadState.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { WallScreen } from '../../shared/ui/WallScreen.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { CreateRoomForm } from './CreateRoomForm.tsx';
import { themesQuery } from './room-queries.ts';

export function CreateRoomPage() {
  const { t } = useTranslation();
  useDocumentTitle(`${t('lobby.create.title')}: Alias`);
  const themes = useQuery(themesQuery);

  return (
    <WallScreen headline={t('lobby.create.headline')} words="night">
      <Panel title={t('lobby.create.title')}>
        {themes.data ? (
          <CreateRoomForm themes={themes.data} />
        ) : (
          <LoadState
            error={themes.error}
            loading={t('lobby.create.loading')}
            retry={() => void themes.refetch()}
          />
        )}
        <div>
          <TextLink to={PATHS.home}>{t('lobby.create.cancel')}</TextLink>
        </div>
      </Panel>
    </WallScreen>
  );
}
