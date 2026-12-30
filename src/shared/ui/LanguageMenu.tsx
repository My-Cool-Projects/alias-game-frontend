import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';

import { LANGUAGES } from '../../i18n/languages.ts';
import { buttonStyles } from './button-styles.ts';

/** The language of the interface. The words of a game have their own, set in its room. */
export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const current = LANGUAGES.find(({ code }) => code === i18n.language) ?? LANGUAGES[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={buttonStyles({ variant: 'outline' })}
        aria-label={`${t('language')}: ${current.name}`}
      >
        <span className="uppercase">{current.code}</span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-4 fill-none stroke-current stroke-[2.5]"
        >
          <path d="M3 6l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-10 max-h-(--radix-dropdown-menu-content-available-height) min-w-52 overflow-y-auto rounded-[1.25rem] bg-panel p-2 shadow-[0_1rem_2rem_rgb(0_0_0/0.45)] ring-2 ring-line"
        >
          <DropdownMenu.RadioGroup
            value={current.code}
            onValueChange={(code) => void i18n.changeLanguage(code)}
          >
            {LANGUAGES.map(({ code, name }) => (
              <DropdownMenu.RadioItem
                key={code}
                value={code}
                lang={code}
                className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-[0.85rem] px-4 font-bold outline-none data-highlighted:inset-ring-2 data-highlighted:inset-ring-chalk data-[state=checked]:bg-sun data-[state=checked]:text-wall data-[state=checked]:data-highlighted:inset-ring-wall"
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
