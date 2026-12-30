import type { ReactNode } from 'react';

import { buttonStyles } from '../ui/button-styles.ts';

interface SubmitButtonProps {
  children: ReactNode;
  /** The form is being sent. The button stays focusable, or the keyboard would lose its place. */
  isPending: boolean;
}

export function SubmitButton({ children, isPending }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      aria-disabled={isPending}
      className={`${buttonStyles()} w-full aria-disabled:cursor-wait aria-disabled:opacity-60`}
    >
      {children}
    </button>
  );
}
