import { useId, type ComponentProps } from 'react';

import { Chevron } from '../ui/Chevron.tsx';
import type { Choice } from './ChoiceField.tsx';

interface SelectFieldProps extends ComponentProps<'select'> {
  label: string;
  options: Choice[];
}

/** The browser's own list: phones show it in their usual way. */
export function SelectField({ label, options, ...select }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold text-chalk">
        {label}
      </label>
      <div className="relative">
        <select
          {...select}
          id={id}
          className="h-12.5 w-full cursor-pointer appearance-none rounded-[0.9rem] border-2 border-line bg-wall pr-12 pl-4 text-chalk"
        >
          {options.map(({ value, label: text, lang }) => (
            <option key={value} value={value} lang={lang}>
              {text}
            </option>
          ))}
        </select>
        <Chevron className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2" />
      </div>
    </div>
  );
}
