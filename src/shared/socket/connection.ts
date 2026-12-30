import { create } from 'zustand';

interface ConnectionState {
  /**
   * `idle`: not connected, and nothing to tell (a guest, or the first moments); `lost`: trying to
   * connect again; `outdated`: the server no longer serves this version of the app.
   */
  status: 'idle' | 'online' | 'lost' | 'outdated';
  /** The server is under maintenance: no room is created and no game starts. */
  isMaintenance: boolean;
}

export const useConnection = create<ConnectionState>()(() => ({
  status: 'idle',
  isMaintenance: false,
}));
