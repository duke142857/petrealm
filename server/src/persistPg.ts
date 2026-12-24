import type { MemoryStore } from "./store";
import { dehydrate, hydrateFromSerialized } from "./persist";

/** DATABASE_URL 存在时用 Postgres 快照，否则走 JSON 文件 */
export async function loadStoreAuto(store: MemoryStore): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    const { loadStore } = await import("./persist");
    loadStore(store);
    return;
  }
  try {
    const { default: pg } = await import("pg");
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    const res = await client.query(
      "SELECT data FROM app_snapshot WHERE id = 1",
    );
    if (res.rows[0]?.data) {
      hydrateFromSerialized(store, res.rows[0].data);
    }
    await client.end();
  } catch (err) {
    console.error("pg load failed, fallback json", err);
    const { loadStore } = await import("./persist");
    loadStore(store);
  }
}

export async function saveStoreAuto(store: MemoryStore): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    const { saveStore } = await import("./persist");
    saveStore(store);
    return;
  }
  try {
    const { default: pg } = await import("pg");
    const data = dehydrate(store);
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    await client.query(
      `INSERT INTO app_snapshot (id, data, updated_at)
       VALUES (1, $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify(data)],
    );
    await client.end();
  } catch (err) {
    console.error("pg save failed, fallback json", err);
    const { saveStore } = await import("./persist");
    saveStore(store);
  }
}