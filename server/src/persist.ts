import type { ConsumeLog } from "@petrealm/shared";
import type { MemoryStore } from "./store";

/** 仅用于旧版 store.json 一次性迁入 Postgres，运行期不再写本地 JSON */

export interface SerializedStore {
  accounts: [string, unknown][];
  openIdToAccountId: [string, string][];
  worlds: [string, unknown][];
  ownerToWorldId: [string, string][];
  pets: [string, unknown][];
  tombstones: [string, unknown][];
  feedEvents: string[];
  deviceTokens: [string, string][];
  schedules: [string, unknown][];
  friendships: [string, unknown][];
  friendshipPairIndex: [string, string][];
  visits: [string, unknown][];
  realmIdToWorldId?: [string, string][];
  /** @deprecated 迁入 Postgres 前的 JSON */
  micropetIdToWorldId?: [string, string][];
  playerProgress: [string, unknown][];
  notifications: [string, unknown][];
  visitKeys: string[];
  scheduleFireKeys: string[];
  inventory: [string, unknown][];
  transactions: [string, unknown][];
  orders: [string, unknown][];
  consumeLogs: unknown[];
  settings: [string, unknown][];
  portraitJobs: [string, unknown][];
  shelterListings: [string, unknown][];
  orderKeys: string[];
}

export function hydrateFromSerialized(
  store: MemoryStore,
  data: SerializedStore,
): void {
  store.accounts = new Map(data.accounts as never);
  store.openIdToAccountId = new Map(data.openIdToAccountId);
  store.worlds = new Map(data.worlds as never);
  store.ownerToWorldId = new Map(data.ownerToWorldId);
  store.pets = new Map(data.pets as never);
  store.tombstones = new Map(data.tombstones as never);
  store.feedEvents = new Set(data.feedEvents);
  store.deviceTokens = new Map(data.deviceTokens);
  store.schedules = new Map(data.schedules as never);
  store.friendships = new Map(data.friendships as never ?? []);
  store.friendshipPairIndex = new Map(data.friendshipPairIndex ?? []);
  store.visits = new Map(data.visits as never ?? []);
  store.realmIdToWorldId = new Map(
    data.realmIdToWorldId ?? data.micropetIdToWorldId ?? [],
  );
  store.playerProgress = new Map(data.playerProgress as never ?? []);
  store.notifications = new Map(data.notifications as never ?? []);
  store.visitKeys = new Set(data.visitKeys ?? []);
  store.scheduleFireKeys = new Set(data.scheduleFireKeys ?? []);
  store.inventory = new Map(data.inventory as never ?? []);
  store.transactions = new Map(data.transactions as never ?? []);
  store.orders = new Map(data.orders as never ?? []);
  store.consumeLogs = (data.consumeLogs ?? []) as ConsumeLog[];
  store.settings = new Map(data.settings as never ?? []);
  store.portraitJobs = new Map(data.portraitJobs as never ?? []);
  store.shelterListings = new Map(data.shelterListings as never ?? []);
  store.orderKeys = new Set(data.orderKeys ?? []);
}

/** @deprecated 运行期持久化请用 persistPg.saveStoreAuto */
export function dehydrate(_store: MemoryStore): SerializedStore {
  throw new Error("json_dehydrate_removed_use_postgres");
}