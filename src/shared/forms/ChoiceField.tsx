import { useId, type ComponentProps } from 'react';

import { useErrorText } from './use-error-text.ts';

export interface Choice {
  value: string;
  label: string;
  /** The language of the label, when it is not that of the page. */
  lang?: string;
}

interface ChoiceFieldProps extends ComponentProps<'input'> {
  label: string;
  options: Choice[];
  /** The chosen one, when the form does not keep it itself. */
  value?: string;
  /** An error code. */
  error?: string;
}

/** One of a few options, all of them in sight. */
export function ChoiceField({ label, options, value: chosen, error, ...input }: ChoiceFieldProps) {
  const id = useId();
  const { fieldError } = useErrorText();
  return (
    <fieldset aria-describedby={error ? `${id}-note` : undefined} className="min-w-0">
      <legend className="mb-2 font-bold text-chalk">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label: text, lang }) => (
          <label
            key={value}
            lang={lang}
            className="inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-[1.4rem] bg-wall px-4 py-1.5 font-bold text-chalk has-checked:bg-sun has-checked:text-wall"
          >
            <input
              {...input}
              type="radio"
              value={value}
              checked={chosen === undefined ? undefined : value === chosen}
              className="size-4.5 flex-none accent-ink"
            />
            <span className="min-w-0 wrap-anywhere">{text}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-note`} className="mt-1.5 text-[0.9rem] font-bold text-pink">
          {fieldError(error)}
        </p>
      )}
    </fieldset>
  );
}
