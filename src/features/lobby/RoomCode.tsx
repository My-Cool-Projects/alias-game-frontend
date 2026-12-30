import { useTranslation } from 'react-i18next';

export function RoomCode({ code }: { code: string }) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <p className="font-bold">{t('lobby.room.code')}</p>
      <h1 className="wall-text text-[3.4rem] leading-none text-sun md:text-[4rem]">{code}</h1>
    </div>
  );
}
