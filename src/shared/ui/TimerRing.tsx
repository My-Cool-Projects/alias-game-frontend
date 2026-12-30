const PAINT = 'conic-gradient(#f5d547 0%, #ec8a55 12%, #db3069 32%, #7a3b86 52%, #2a5cc4 70%)';

interface TimerRingProps {
  /** The time that is left, as the player reads it: "0:42". */
  label: string;
  /** The share of the time that is left, from 0 to 1; `still` while the time does not run. */
  left: number | 'still';
}

export function TimerRing({ label, left }: TimerRingProps) {
  return (
    <div
      className="relative z-2 size-26 flex-none rounded-full p-[0.6rem]"
      style={{
        background:
          left === 'still'
            ? 'var(--color-sun)'
            : `conic-gradient(transparent ${left * 100}%, var(--color-ring-off) ${left * 100}%), ${PAINT}`,
      }}
    >
      <div className="wall-text grid h-full place-items-center rounded-full bg-panel text-[1.9rem] leading-none text-sun">
        {label}
      </div>
    </div>
  );
}
