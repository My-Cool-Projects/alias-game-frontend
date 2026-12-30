import { z } from 'zod';

// A guest who opens the link of a room has to sign in, or even to sign up, which leads through an
// email and another tab. The invitation waits in localStorage meanwhile.

const KEY = 'alias.invitation';
/** As long as the link that activates an account works. */
const LIFETIME_MS = 24 * 60 * 60 * 1000;

const invitation = z.object({ code: z.string().regex(/^[A-Z0-9]{8}$/), until: z.number() });

export function keepInvitation(code: string): void {
  try {
    const value = { code: code.toUpperCase(), until: Date.now() + LIFETIME_MS };
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Without storage the player opens the link again.
  }
}

/** The code of the room the player was invited to, once. */
export function takeInvitation(): string | null {
  try {
    const stored = localStorage.getItem(KEY);
    if (!stored) return null;
    localStorage.removeItem(KEY);
    const { data } = invitation.safeParse(JSON.parse(stored));
    return data && data.until > Date.now() ? data.code : null;
  } catch {
    return null;
  }
}
