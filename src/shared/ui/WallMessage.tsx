const TONES = { plain: 'text-chalk', hint: 'text-sky', guessed: 'text-sun' };

const TILTS = ['-rotate-[0.8deg]', 'rotate-[0.6deg]', '-rotate-[0.5deg]', 'rotate-[0.4deg]'];

interface WallMessageProps {
  author: string;
  text: string;
  tone?: keyof typeof TONES;
  /** The message's place in the chat: neighbours are tilted differently. */
  index: number;
}

/** A chat message painted on the wall. */
export function WallMessage({ author, text, tone = 'plain', index }: WallMessageProps) {
  return (
    <li
      className={`wall-text w-fit whitespace-pre-line origin-left text-[1.7rem] leading-[1.15] wrap-anywhere md:text-[2.1rem] ${TONES[tone]} ${TILTS[index % TILTS.length]}`}
    >
      <span className="opacity-85">{author}:</span> {text}
    </li>
  );
}
