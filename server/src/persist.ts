import fs from "node:fs";
import path from "node:path";
import type { ConsumeLog } from "@micropet/shared";
import type { MemoryStore } from "./store";

const DATA_DIR = path.join(__dirname, "..", "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

export function loadStore(store: MemoryStore): void {
  if (!fs.existsSync(STORE_FILE)) {
    return;
  }
  const raw = fs.readFileSync(STORE_FILE, "utf8");
  const data = JSON.parse(raw) as SerializedStore;
  hydrateFromSerialized(store, data);
}

export function saveStore(store: MemoryStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const data = dehydrate(store);
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf8");
}

interface SerializedStore {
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
  micropetIdToWorldId: [string, string][];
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

export function hydrateFromSerialized(store: MemoryStore, data: SerializedStore): void {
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
  store.micropetIdToWorldId = new Map(data.micropetIdToWorldId ?? []);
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

export function dehydrate(store: MemoryStore): SerializedStore {
  return {
    accounts: [...store.accounts.entries()],
    openIdToAccountId: [...store.openIdToAccountId.entries()],
    worlds: [...store.worlds.entries()],
    ownerToWorldId: [...store.ownerToWorldId.entries()],
    pets: [...store.pets.entries()],
    tombstones: [...store.tombstones.entries()],
    feedEvents: [...store.feedEvents],
    deviceTokens: [...store.deviceTokens.entries()],
    schedules: [...store.schedules.entries()],
    friendships: [...store.friendships.entries()],
    friendshipPairIndex: [...store.friendshipPairIndex.entries()],
    visits: [...store.visits.entries()],
    micropetIdToWorldId: [...store.micropetIdToWorldId.entries()],
    playerProgress: [...store.playerProgress.entries()],
    notifications: [...store.notifications.entries()],
    visitKeys: [...store.visitKeys],
    scheduleFireKeys: [...store.scheduleFireKeys],
    inventory: [...store.inventory.entries()],
    transactions: [...store.transactions.entries()],
    orders: [...store.orders.entries()],
    consumeLogs: store.consumeLogs,
    settings: [...store.settings.entries()],
    portraitJobs: [...store.portraitJobs.entries()],
    shelterListings: [...store.shelterListings.entries()],
    orderKeys: [...store.orderKeys],
  };
}