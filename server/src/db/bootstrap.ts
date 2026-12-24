import fs from "node:fs";
import path from "node:path";
import type { MemoryStore } from "../store";
import { hydrateFromSerialized } from "../persist";
import type pg from "pg";
import { isDatabaseEmpty, loadStoreFromDb, saveStoreToDb } from "./repository";
import { runMigrations } from "./migrate";

const LEGACY_FILE = path.join(__dirname, "..", "..", "data", "store.json");

export async function bootstrapDatabase(
  client: pg.PoolClient,
  store: MemoryStore,
): Promise<void> {
  await runMigrations(client);
  if ((await isDatabaseEmpty(client)) && fs.existsSync(LEGACY_FILE)) {
    const raw = fs.readFileSync(LEGACY_FILE, "utf8");
    const data = JSON.parse(raw);
    hydrateFromSerialized(store, data);
    await saveStoreToDb(client, store);
    fs.renameSync(LEGACY_FILE, `${LEGACY_FILE}.migrated`);
  }
  await loadStoreFromDb(client, store);
}