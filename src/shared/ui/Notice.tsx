import type { ReactNode } from 'react';

const TONES = {
  info: 'bg-chalk text-wall',
  warning: 'bg-sun text-wall',
  error: 'inset-ring-2 inset-ring-berry text-chalk',
};

interface NoticeProps {
  tone?: keyof typeof TONES;
  children: ReactNode;
}

export function Notice({ tone = 'info', children }: NoticeProps) {
  return <p className={`rounded-[0.9rem] px-4 py-3 font-bold ${TONES[tone]}`}>{children}</p>;
}
