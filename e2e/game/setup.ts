import { removeBackend, startBackend } from './backend.ts';

/** Starts the backend before the test; what it returns runs after it, also when it failed. */
export default async function setup() {
  try {
    await startBackend();
  } catch (error) {
    await removeBackend().catch(() => undefined);
    throw error;
  }
  return async () => {
    await removeBackend();
  };
}
