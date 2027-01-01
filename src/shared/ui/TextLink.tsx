import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface TextLinkProps {
  to: string;
  /** For a page that is read in the middle of a form: what is filled in stays. */
  newTab?: boolean;
  children: ReactNode;
}

export function TextLink({ to, newTab = false, children }: TextLinkProps) {
  return (
    <Link
      to={to}
      target={newTab ? '_blank' : undefined}
      className="relative z-2 inline-block py-2.5 font-bold text-sun underline"
    >
      {children}
    </Link>
  );
}
