import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';

import { LANGUAGES } from '../../i18n/languages.ts';
import { buttonStyles } from './button-styles.ts';
import { Chevron } from './Chevron.tsx';
import { MENU, MENU_ITEM } from './menu-styles.ts';

/** The language of the interface. The words of a game have their own, set in its room. */
export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find(({ code }) => code === i18n.language) ?? LANGUAGES[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={buttonStyles({ variant: 'outline' })}
        // With the visible text, so that voice control finds the button by it.
        aria-label={`${t('language')}: ${current.code.toUpperCase()}, ${current.name}`}
      >
        <span className="uppercase">{current.code}</span>
        <Chevron />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} collisionPadding={8} className={MENU}>
          <DropdownMenu.RadioGroup
            value={current.code}
            onValueChange={(code) => void i18n.changeLanguage(code)}
          >
            {LANGUAGES.map(({ code, name }) => (
              <DropdownMenu.RadioItem
                key={code}
                value={code}
                lang={code}
                className={`${MENU_ITEM} data-[state=checked]:bg-sun data-[state=checked]:text-wall data-[state=checked]:data-highlighted:inset-ring-wall`}
              >
                {name}
                <span aria-hidden className="uppercase">
                  {code}
                </span>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
