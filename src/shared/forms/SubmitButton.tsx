import type { ReactNode } from 'react';

import { buttonStyles, type ButtonStyle } from '../ui/button-styles.ts';

interface SubmitButtonProps {
  children: ReactNode;
  /** The form is being sent. The button stays focusable, or the keyboard would lose its place. */
  isPending: boolean;
  variant?: ButtonStyle['variant'];
}

export function SubmitButton({ children, isPending, variant }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      aria-disabled={isPending}
      className={`${buttonStyles({ variant })} w-full aria-disabled:cursor-wait aria-disabled:opacity-60`}
    >
      {children}
    </button>
  );
}
