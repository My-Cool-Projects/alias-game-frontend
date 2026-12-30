import { useId, type ReactNode } from 'react';

/** The mortar lines of a brick pattern, sized in em so that the bricks grow with the text. */
function Mortar({ fill }: { fill: string }) {
  return (
    <>
      <rect width="8em" height=".16em" fill={fill} />
      <rect y="3em" width="8em" height=".16em" fill={fill} />
      <rect width=".16em" height="3em" fill={fill} />
      <rect x="4em" y="3em" width=".16em" height="3em" fill={fill} />
    </>
  );
}

/**
 * The brick wall behind a page. Its mortar is drawn a second time over the content (z-1), so that
 * painted text looks sprayed onto the bricks. Give `relative z-2` to what lies on top of the wall,
 * such as panels and buttons.
 */
export function Wall({ children }: { children: ReactNode }) {
  const id = useId();
  return (
    <div className="relative isolate flex min-h-dvh flex-col gap-5 overflow-clip p-4 md:px-8 md:py-6">
      <svg aria-hidden className="pointer-events-none absolute inset-0 -z-1 size-full">
        <pattern id={`${id}bricks`} width="8em" height="6em" patternUnits="userSpaceOnUse">
          <rect x=".16em" y=".16em" width="7.84em" height="2.84em" fill="#fff" opacity=".035" />
          <Mortar fill="#2b2b2a" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#${id}bricks)`} />
      </svg>
      <div aria-hidden className="wall-glow pointer-events-none absolute inset-0 -z-1" />
      {children}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 z-1 size-full opacity-50 mix-blend-multiply"
      >
        <pattern id={`${id}mortar`} width="8em" height="6em" patternUnits="userSpaceOnUse">
          <Mortar fill="rgb(20 20 20 / 0.34)" />
        </pattern>
        <rect width="100%" height="100%" fill={`url(#${id}mortar)`} />
      </svg>
    </div>
  );
}
