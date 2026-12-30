import type { ReactNode } from 'react';
import { Link } from 'react-router';

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="relative z-2 inline-block py-2.5 font-bold text-sun underline">
      {children}
    </Link>
  );
}
