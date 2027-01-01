import { useId, type ComponentProps } from 'react';

import { useErrorText } from './use-error-text.ts';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: string;
  /** An error code. */
  error?: string;
}

export function TextField({ label, hint, error, ...input }: TextFieldProps) {
  const id = useId();
  const { fieldError } = useErrorText();
  const note = error ? fieldError(error) : hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold text-chalk">
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`h-12.5 w-full rounded-[0.9rem] border-2 bg-wall px-4 text-chalk placeholder:text-chalk-dim/75 ${error ? 'border-berry' : 'border-line'}`}
      />
      {note && (
        <p
          id={`${id}-note`}
          className={`text-[0.9rem] ${error ? 'font-bold text-pink' : 'text-chalk-dim'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
