import type {
  Account,
  FeedSchedule,
  Friendship,
  NotifyMessage,
  Pet,
  PlayerProgress,
  Tombstone,
  Visit,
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

  friendships = new Map<string, Friendship>();

  friendshipPairIndex = new Map<string, string>();

  visits = new Map<string, Visit>();

  micropetIdToWorldId = new Map<string, string>();

  playerProgress = new Map<string, PlayerProgress>();

  notifications = new Map<string, NotifyMessage>();

  visitKeys = new Set<string>();

  scheduleFireKeys = new Set<string>();
}