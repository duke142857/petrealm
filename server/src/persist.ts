import fs from "node:fs";
import path from "node:path";
import type { MemoryStore } from "./store";

const DATA_DIR = path.join(__dirname, "..", "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

export function loadStore(store: MemoryStore): void {
  if (!fs.existsSync(STORE_FILE)) {
    return;
  }
  const raw = fs.readFileSync(STORE_FILE, "utf8");
  const data = JSON.parse(raw) as SerializedStore;
  hydrate(store, data);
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
}

function hydrate(store: MemoryStore, data: SerializedStore): void {
  store.accounts = new Map(data.accounts as never);
  store.openIdToAccountId = new Map(data.openIdToAccountId);
  store.worlds = new Map(data.worlds as never);
  store.ownerToWorldId = new Map(data.ownerToWorldId);
  store.pets = new Map(data.pets as never);
  store.tombstones = new Map(data.tombstones as never);
  store.feedEvents = new Set(data.feedEvents);
  store.deviceTokens = new Map(data.deviceTokens);
  store.schedules = new Map(data.schedules as never);
}

function dehydrate(store: MemoryStore): SerializedStore {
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
  };
}