const SETS = {
  day: [
    { lang: 'en', text: 'lighthouse', style: 'text-chalk -rotate-4' },
    { lang: 'ru', text: 'якорь', style: 'text-pink rotate-3' },
    { lang: 'uk', text: 'соняшник', style: 'text-sky -rotate-2' },
    { lang: 'ru', text: 'чемодан', style: 'text-chalk rotate-2' },
  ],
  night: [
    { lang: 'uk', text: 'їжак', style: 'text-sky -rotate-3' },
    { lang: 'en', text: 'umbrella', style: 'text-pink rotate-2' },
    { lang: 'ru', text: 'скворечник', style: 'text-chalk -rotate-4' },
  ],
};

export type WallWordsSet = keyof typeof SETS;

/**
 * Words painted for decoration. They are in all three game languages at once, whatever the
 * language of the interface is. Phones have no room for them.
 */
export function WallWords({ set }: { set: WallWordsSet }) {
  return (
    <div aria-hidden className="hidden flex-wrap gap-x-9.5 gap-y-2.5 md:flex">
      {SETS[set].map(({ lang, text, style }) => (
        <span key={text} lang={lang} className={`wall-text text-[2.8rem] leading-[1.1] ${style}`}>
          {text}
        </span>
      ))}
    </div>
  );
}
