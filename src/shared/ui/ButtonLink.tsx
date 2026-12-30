import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { buttonStyles, type ButtonStyle } from './button-styles.ts';

interface ButtonLinkProps extends ButtonStyle {
  to: string;
  children: ReactNode;
}

export function ButtonLink({ to, children, ...style }: ButtonLinkProps) {
  return (
    <Link to={to} className={buttonStyles(style)}>
      {children}
    </Link>
  );
}
