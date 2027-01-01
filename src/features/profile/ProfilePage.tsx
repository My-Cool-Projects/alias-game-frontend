import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { LoadState } from '../../shared/LoadState.tsx';
import { useProfile } from '../../shared/session/use-profile.ts';
import { buttonStyles } from '../../shared/ui/button-styles.ts';
import { ButtonLink } from '../../shared/ui/ButtonLink.tsx';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { logout } from '../auth/auth-api.ts';
import { ProfileForm } from './ProfileForm.tsx';
import { Stats } from './Stats.tsx';

/** The player's own statistics and account. Nobody else can see them. */
export function ProfilePage() {
  const { t } = useTranslation();
  useDocumentTitle(t('profile.title'));
  const { data: profile, error, refetch } = useProfile();

  return (
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] md:gap-10">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="@container pb-2">
          <PaintedText fit>{profile?.nickname ?? t('nav.profile')}</PaintedText>
        </div>
        <Stats />
      </div>
      <Panel title={t('profile.data')}>
        {profile ? (
          <>
            <ProfileForm profile={profile} />
            <hr className="border-t-2 border-wall" />
            <p className="wrap-anywhere">{profile.email}</p>
            <ButtonLink to={PATHS.security} variant="outline">
              {t('profile.credentials')}
            </ButtonLink>
          </>
        ) : (
          <LoadState error={error} loading={t('profile.loading')} retry={() => void refetch()} />
        )}
        <LogoutButton />
        <p>
          <TextLink to={PATHS.privacy}>{t('privacy.link')}</TextLink>
        </p>
      </Panel>
    </div>
  );
}

function LogoutButton() {
  const { t } = useTranslation();
  const { mutate, isPending, error } = useMutation({ mutationFn: logout });
  return (
    <>
      <FormError error={error} />
      <button
        type="button"
        aria-disabled={isPending}
        onClick={() => {
          if (!isPending) mutate();
        }}
        className={`${buttonStyles({ variant: 'outline' })} aria-disabled:opacity-60`}
      >
        {t('profile.logout')}
      </button>
    </>
  );
}
