import { JsonFileStore } from './jsonStore.js';
import type { BoardStore } from './types.js';

export type { BoardStore, BoardPatch } from './types.js';

export async function createStore(): Promise<BoardStore> {
  const modeEnv = (process.env.STORAGE_MODE || '').toLowerCase();
  const hasGcpSignals = Boolean(
    process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.FIRESTORE_EMULATOR_HOST ||
      process.env.K_SERVICE
  );

  const shouldUseFirestore =
    modeEnv === 'firestore' || (modeEnv !== 'json' && hasGcpSignals);

  if (shouldUseFirestore) {
    const { FirestoreStore } = await import('./firestoreStore.js');
    return new FirestoreStore();
  }

  return new JsonFileStore();
}
