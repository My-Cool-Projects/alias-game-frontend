import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { useProfile } from '../../shared/session/use-profile.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { WallWords } from '../../shared/ui/WallWords.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { logout } from '../auth/auth-api.ts';

/** The start page of a signed-in player. Rooms come here next. */
export function HomePage() {
  const { t } = useTranslation();
  useDocumentTitle(t('home.title'));
  const profile = useProfile();
  const signOut = useMutation({ mutationFn: logout });

  return (
    <div className="grid flex-1 content-start items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:content-center md:gap-10">
      <div className="flex min-w-0 flex-col items-start gap-10">
        <PaintedText>{t('home.headline')}</PaintedText>
        <WallWords set="day" />
      </div>
      <Panel title={profile.data?.nickname ?? t('home.account')}>
        {profile.data && <p className="wrap-anywhere">{profile.data.email}</p>}
        <FormError error={signOut.error ?? profile.error} />
        <button
          type="button"
          aria-disabled={signOut.isPending}
          onClick={() => {
            if (!signOut.isPending) signOut.mutate();
          }}
          className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
        >
          {t('home.logout')}
        </button>
        <div>
          <TextLink to={PATHS.rules}>{t('landing.rules')}</TextLink>
        </div>
      </Panel>
    </div>
  );
}
