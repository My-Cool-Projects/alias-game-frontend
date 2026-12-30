import { useTranslation } from 'react-i18next';

import { PATHS } from '../../app/paths.ts';
import { useProfile } from '../../shared/session/use-profile.ts';
import { PaintedText } from '../../shared/ui/PaintedText.tsx';
import { Panel } from '../../shared/ui/Panel.tsx';
import { TextLink } from '../../shared/ui/TextLink.tsx';
import { useDocumentTitle } from '../../shared/use-document-title.ts';
import { ChangeEmailForm } from './ChangeEmailForm.tsx';
import { ChangePasswordForm } from './ChangePasswordForm.tsx';

/** What the player signs in with. Every change needs the current password. */
export function SecurityPage() {
  const { t } = useTranslation();
  useDocumentTitle(`${t('profile.credentials')}: Alias`);
  const email = useProfile().data?.email;

  return (
    <>
      <div className="pb-3">
        <PaintedText>{t('profile.security.headline')}</PaintedText>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Panel title={t('profile.security.passwordTitle')}>
          <ChangePasswordForm email={email} />
        </Panel>
        <Panel title={t('profile.security.emailTitle')}>
          {email && <p className="wrap-anywhere">{t('profile.security.emailNow', { email })}</p>}
          <ChangeEmailForm />
        </Panel>
      </div>
      <div>
        <TextLink to={PATHS.profile}>{t('profile.security.back')}</TextLink>
      </div>
    </>
  );
}
