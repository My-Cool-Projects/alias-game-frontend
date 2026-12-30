import { create } from 'zustand';

/** The room the host removed the player from, until they enter a room again. */
export const useRemoved = create<{ from: string | null }>()(() => ({ from: null }));

export const rememberRemoved = (from: string | null) => useRemoved.setState({ from });
