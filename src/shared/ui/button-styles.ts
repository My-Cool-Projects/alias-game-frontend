const BASE =
  'relative z-2 inline-flex items-center justify-center gap-2.5 rounded-full text-center font-extrabold';

const VARIANTS = {
  primary: 'bg-linear-100 from-sun to-orange text-wall',
  accent: 'bg-linear-100 from-ink to-violet text-chalk',
  light: 'bg-chalk text-wall',
  outline: 'bg-panel text-chalk inset-ring-2 inset-ring-line',
};

const SIZES = {
  /** Three in a row fit a phone. */
  sm: 'min-h-12 px-3.5 py-1.5 md:px-4.5',
  md: 'min-h-12 px-5.5 py-1.5',
  lg: 'min-h-14.5 px-8 py-1.5 text-[1.2rem]',
};

export interface ButtonStyle {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

/** The look of a button, for a <button> and for a link that looks like one. */
export function buttonStyles({ variant = 'primary', size = 'md' }: ButtonStyle = {}): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}
