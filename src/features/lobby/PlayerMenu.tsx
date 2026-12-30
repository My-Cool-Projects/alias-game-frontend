import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';

import { MENU, MENU_ITEM } from '../../shared/ui/menu-styles.ts';
import type { Player } from './rooms-api.ts';

export type HostAction = 'room:host' | 'room:kick';

interface PlayerMenuProps {
  player: Player;
  onAction: (action: HostAction, userId: string) => void;
}

/** What the host can do with another player. */
export function PlayerMenu({ player: { userId, nickname }, onAction }: PlayerMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={t('lobby.host.actions', { nickname })}
        className="-my-1.5 -mr-2.5 ml-auto grid size-11 flex-none cursor-pointer place-items-center rounded-[0.8rem] text-chalk"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">
          <circle cx="4" cy="10" r="2" />
          <circle cx="10" cy="10" r="2" />
          <circle cx="16" cy="10" r="2" />
        </svg>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} collisionPadding={8} className={MENU}>
          <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onAction('room:host', userId)}>
            {t('lobby.host.handOver')}
          </DropdownMenu.Item>
          <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onAction('room:kick', userId)}>
            {t('lobby.host.remove')}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
