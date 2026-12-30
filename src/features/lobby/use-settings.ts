import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { sendEvent } from '../../shared/socket/game-socket.ts';
import type { NewRoom, Room } from './rooms-api.ts';

interface Draft {
  changes: Partial<NewRoom>;
  /** Of the room they were made to. */
  version: number;
}

/**
 * The settings of a room for its host. Every change is sent at once and shown before the server
 * answers; after a refusal the settings are again those of the server.
 */
export function useSettings(room: Room) {
  const { code, version } = room;
  /** In the state, as the mutation reports a tick later: the old value would flash. */
  const [draft, setDraft] = useState<Draft | null>(null);
  const save = useMutation({
    // One after another, or the server might apply an older change last.
    scope: { id: 'room:settings' },
    mutationFn: ({ changes }: Draft) => sendEvent('room:settings', { code, ...changes }),
    // Unless a later change is on its way.
    onError: (_, refused) => setDraft((current) => (current === refused ? null : current)),
  });
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  // Accepted changes come back in the next snapshot of the room, a little after the answer.
  const isAhead = draft !== null && (save.isPending || draft.version === version);
  const unconfirmed = isAhead ? draft.changes : {};
  const settings: NewRoom = {
    language: room.language,
    themeId: room.theme.id,
    roundSeconds: room.roundSeconds,
    targetScore: room.targetScore,
    ...unconfirmed,
  };

  return {
    settings,
    error: save.error,
    change: (changes: Partial<NewRoom>) => {
      // Together with those on the way, so that the latest answer is about all of them.
      const next = { changes: { ...unconfirmed, ...changes }, version };
      setDraft(next);
      lastSave.current = save.mutateAsync(next);
      // Shown as `error`.
      lastSave.current.catch(() => {});
    },
    /** Waits for the changes on the way. False: the last one was refused. */
    settle: async (): Promise<boolean> => {
      const last = lastSave.current;
      lastSave.current = Promise.resolve();
      return last.then(
        () => true,
        () => false,
      );
    },
  };
}
