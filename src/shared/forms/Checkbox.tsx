import { useId, type ComponentProps } from 'react';

import { useErrorText } from './use-error-text.ts';

interface CheckboxProps extends ComponentProps<'input'> {
  label: string;
  /** An error code. */
  error?: string;
}

export function Checkbox({ label, error, ...input }: CheckboxProps) {
  const id = useId();
  const { fieldError } = useErrorText();
  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          {...input}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-note` : undefined}
          className="mt-0.5 size-5.5 flex-none accent-berry"
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-note`} className="text-[0.9rem] font-bold text-pink">
          {fieldError(error)}
        </p>
      )}
    </div>
  );
}
