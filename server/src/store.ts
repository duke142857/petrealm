import type {
  Account,
  FeedSchedule,
  Pet,
  Tombstone,
  World,
} from "@micropet/shared";

export interface Session {
  token: string;
  account_id: string;
}

export class MemoryStore {
  accounts = new Map<string, Account>();

  openIdToAccountId = new Map<string, string>();

  worlds = new Map<string, World>();

  ownerToWorldId = new Map<string, string>();

  pets = new Map<string, Pet>();

  tombstones = new Map<string, Tombstone>();

  sessions = new Map<string, Session>();

  feedEvents = new Set<string>();

  deviceTokens = new Map<string, string>();

  schedules = new Map<string, FeedSchedule>();
}