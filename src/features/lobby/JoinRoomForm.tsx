import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { roomPath } from '../../app/paths.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import { SubmitButton } from '../../shared/forms/SubmitButton.tsx';
import { TextField } from '../../shared/forms/TextField.tsx';
import { useApiForm } from '../../shared/forms/use-api-form.ts';
import { rememberEntered } from './room-queries.ts';
import { joinSchema } from './room-schemas.ts';
import { joinRoom } from './rooms-api.ts';

export function JoinRoomForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { form, onSubmit, isPending, formError } = useApiForm({
    schema: joinSchema,
    defaultValues: { code: '' },
    send: ({ code }) => joinRoom(code),
    onSuccess: (_, room) => {
      rememberEntered(room);
      void navigate(roomPath(room.code));
    },
    fieldOfCode: { ROOM_NOT_FOUND: 'code', ROOM_IN_GAME: 'code', ROOM_FULL: 'code' },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        {...form.register('code')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="K7P2QX9M"
        label={t('home.code')}
        hint={t('home.codeHint')}
        error={form.formState.errors.code?.message}
      />
      <FormError error={formError} />
      <SubmitButton isPending={isPending} variant="light">
        {t('home.join')}
      </SubmitButton>
    </form>
  );
}
