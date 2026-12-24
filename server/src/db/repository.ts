import { normalizePlatformConfig } from "@petrealm/shared";
import type { MemoryStore } from "../store";
import type pg from "pg";

type JsonMap = Map<string, unknown>;

async function loadJsonMap(
  client: pg.PoolClient,
  namespace: string,
): Promise<JsonMap> {
  const res = await client.query<{ id: string; data: unknown }>(
    "SELECT id, data FROM kv_json WHERE namespace = $1",
    [namespace],
  );
  const map = new Map<string, unknown>();
  for (const row of res.rows) {
    map.set(row.id, row.data);
  }
  return map;
}

async function loadStringMap(
  client: pg.PoolClient,
  namespace: string,
): Promise<Map<string, string>> {
  const res = await client.query<{ key: string; value: string }>(
    "SELECT key, value FROM kv_string_map WHERE namespace = $1",
    [namespace],
  );
  return new Map(res.rows.map((r) => [r.key, r.value]));
}

async function loadSet(
  client: pg.PoolClient,
  namespace: string,
): Promise<Set<string>> {
  const res = await client.query<{ member: string }>(
    "SELECT member FROM kv_set WHERE namespace = $1",
    [namespace],
  );
  return new Set(res.rows.map((r) => r.member));
}

async function loadJsonBlob(
  client: pg.PoolClient,
  namespace: string,
): Promise<unknown> {
  const res = await client.query<{ data: unknown }>(
    "SELECT data FROM kv_json_blob WHERE namespace = $1",
    [namespace],
  );
  return res.rows[0]?.data ?? null;
}

export async function loadStoreFromDb(
  client: pg.PoolClient,
  store: MemoryStore,
): Promise<void> {
  store.accounts = (await loadJsonMap(client, "accounts")) as never;
  store.worlds = (await loadJsonMap(client, "worlds")) as never;
  store.pets = (await loadJsonMap(client, "pets")) as never;
  store.tombstones = (await loadJsonMap(client, "tombstones")) as never;
  store.schedules = (await loadJsonMap(client, "schedules")) as never;
  store.friendships = (await loadJsonMap(client, "friendships")) as never;
  store.visits = (await loadJsonMap(client, "visits")) as never;
  store.playerProgress = (await loadJsonMap(client, "player_progress")) as never;
  store.notifications = (await loadJsonMap(client, "notifications")) as never;
  store.inventory = (await loadJsonMap(client, "inventory")) as never;
  store.transactions = (await loadJsonMap(client, "transactions")) as never;
  store.orders = (await loadJsonMap(client, "orders")) as never;
  store.settings = (await loadJsonMap(client, "settings")) as never;
  store.portraitJobs = (await loadJsonMap(client, "portrait_jobs")) as never;
  store.shelterListings = (await loadJsonMap(client, "shelter_listings")) as never;
  store.nfcBlockBindings = (await loadJsonMap(
    client,
    "nfc_block_bindings",
  )) as never;
  store.neighborGifts = (await loadJsonMap(client, "neighbor_gifts")) as never;

  store.neighborGiftKeys = await loadSet(client, "neighbor_gift_keys");

  store.openIdToAccountId = await loadStringMap(client, "open_id_index");
  store.ownerToWorldId = await loadStringMap(client, "owner_world_index");
  store.deviceTokens = await loadStringMap(client, "device_token_index");
  store.friendshipPairIndex = await loadStringMap(
    client,
    "friendship_pair_index",
  );
  store.realmIdToWorldId = await loadStringMap(client, "realm_id_index");
  if (store.realmIdToWorldId.size === 0) {
    store.realmIdToWorldId = await loadStringMap(client, "micropet_id_index");
  }

  store.sessions = new Map();
  const sessionRows = await loadJsonMap(client, "sessions");
  for (const [token, session] of sessionRows) {
    store.sessions.set(token, session as never);
  }

  store.feedEvents = await loadSet(client, "feed_events");
  store.visitKeys = await loadSet(client, "visit_keys");
  store.scheduleFireKeys = await loadSet(client, "schedule_fire_keys");
  store.orderKeys = await loadSet(client, "order_keys");

  const logs = await loadJsonBlob(client, "consume_logs");
  store.consumeLogs = Array.isArray(logs) ? (logs as never) : [];

  const platform = await loadJsonBlob(client, "platform_config");
  store.platformConfig = normalizePlatformConfig(platform as never);
}

async function flushJsonMap(
  client: pg.PoolClient,
  namespace: string,
  map: JsonMap,
): Promise<void> {
  await client.query("DELETE FROM kv_json WHERE namespace = $1", [namespace]);
  for (const [id, data] of map) {
    await client.query(
      `INSERT INTO kv_json (namespace, id, data, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())`,
      [namespace, id, JSON.stringify(data)],
    );
  }
}

async function flushStringMap(
  client: pg.PoolClient,
  namespace: string,
  map: Map<string, string>,
): Promise<void> {
  await client.query("DELETE FROM kv_string_map WHERE namespace = $1", [
    namespace,
  ]);
  for (const [key, value] of map) {
    await client.query(
      "INSERT INTO kv_string_map (namespace, key, value) VALUES ($1, $2, $3)",
      [namespace, key, value],
    );
  }
}

async function flushSet(
  client: pg.PoolClient,
  namespace: string,
  set: Set<string>,
): Promise<void> {
  await client.query("DELETE FROM kv_set WHERE namespace = $1", [namespace]);
  for (const member of set) {
    await client.query(
      "INSERT INTO kv_set (namespace, member) VALUES ($1, $2)",
      [namespace, member],
    );
  }
}

async function flushJsonBlob(
  client: pg.PoolClient,
  namespace: string,
  data: unknown,
): Promise<void> {
  await client.query(
    `INSERT INTO kv_json_blob (namespace, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (namespace) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    [namespace, JSON.stringify(data)],
  );
}

export async function saveStoreToDb(
  client: pg.PoolClient,
  store: MemoryStore,
): Promise<void> {
  await client.query("BEGIN");
  try {
    await flushJsonMap(client, "accounts", store.accounts);
    await flushJsonMap(client, "worlds", store.worlds);
    await flushJsonMap(client, "pets", store.pets);
    await flushJsonMap(client, "tombstones", store.tombstones);
    await flushJsonMap(client, "schedules", store.schedules);
    await flushJsonMap(client, "friendships", store.friendships);
    await flushJsonMap(client, "visits", store.visits);
    await flushJsonMap(client, "player_progress", store.playerProgress);
    await flushJsonMap(client, "notifications", store.notifications);
    await flushJsonMap(client, "inventory", store.inventory);
    await flushJsonMap(client, "transactions", store.transactions);
    await flushJsonMap(client, "orders", store.orders);
    await flushJsonMap(client, "settings", store.settings);
    await flushJsonMap(client, "portrait_jobs", store.portraitJobs);
    await flushJsonMap(
      client,
      "shelter_listings",
      store.shelterListings,
    );
    await flushJsonMap(client, "nfc_block_bindings", store.nfcBlockBindings);
    await flushJsonMap(client, "neighbor_gifts", store.neighborGifts);

    await flushSet(client, "neighbor_gift_keys", store.neighborGiftKeys);

    const sessionMap: JsonMap = new Map();
    for (const [token, session] of store.sessions) {
      sessionMap.set(token, session);
    }
    await flushJsonMap(client, "sessions", sessionMap);

    await flushStringMap(client, "open_id_index", store.openIdToAccountId);
    await flushStringMap(client, "owner_world_index", store.ownerToWorldId);
    await flushStringMap(client, "device_token_index", store.deviceTokens);
    await flushStringMap(
      client,
      "friendship_pair_index",
      store.friendshipPairIndex,
    );
    await flushStringMap(client, "realm_id_index", store.realmIdToWorldId);

    await flushSet(client, "feed_events", store.feedEvents);
    await flushSet(client, "visit_keys", store.visitKeys);
    await flushSet(client, "schedule_fire_keys", store.scheduleFireKeys);
    await flushSet(client, "order_keys", store.orderKeys);

    await flushJsonBlob(client, "consume_logs", store.consumeLogs);
    await flushJsonBlob(client, "platform_config", store.platformConfig);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
}

export async function isDatabaseEmpty(
  client: pg.PoolClient,
): Promise<boolean> {
  const res = await client.query<{ c: string }>(
    "SELECT COUNT(*)::text AS c FROM kv_json",
  );
  return res.rows[0]?.c === "0";
}