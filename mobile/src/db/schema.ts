import type { SQLiteDatabase } from 'expo-sqlite';

// Migration par PRAGMA user_version, comme documenté par expo-sqlite pour SQLiteProvider.onInit.
const DATABASE_VERSION = 1;

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = result?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS history (
        id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL,
        input_type TEXT NOT NULL,
        input_value TEXT NOT NULL,
        score INTEGER NOT NULL,
        risk TEXT NOT NULL,
        scam_types TEXT NOT NULL,
        recommendation TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_history_created_at ON history (created_at DESC);
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

export const DATABASE_NAME = 'anti-pepins.db';
