const PAINT = 'conic-gradient(#f5d547 0%, #ec8a55 12%, #db3069 32%, #7a3b86 52%, #2a5cc4 70%)';

interface TimerRingProps {
  /** The time that is left, as the player reads it: "0:42". */
  label: string;
  /** The share of the time that is left, from 0 to 1. */
  left: number;
}

export function TimerRing({ label, left }: TimerRingProps) {
  const edge = `${left * 100}%`;
  return (
    <div
      className="relative z-2 size-26 flex-none rounded-full p-[0.6rem]"
      style={{
        background: `conic-gradient(transparent ${edge}, var(--color-ring-off) ${edge}), ${PAINT}`,
      }}
    >
      <div className="wall-text grid h-full place-items-center rounded-full bg-panel text-[1.9rem] leading-none text-sun">
        {label}
      </div>
    </div>
  );
}
