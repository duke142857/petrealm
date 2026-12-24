import { defaultPlatformConfig, type PlatformConfig } from "@petrealm/shared";
import type {
  Account,
  AccountSettings,
  ConsumeLog,
  FeedSchedule,
  Friendship,
  InventoryItem,
  NotifyMessage,
  Pet,
  PlayerProgress,
  PortraitJob,
  ShelterListing,
  ShopOrder,
  Tombstone,
  Transaction,
  NfcBlockBinding,
  NeighborGift,
  Visit,
  World,
} from "@petrealm/shared";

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

  visitBlockEvents = new Set<string>();

  deviceTokens = new Map<string, string>();

  schedules = new Map<string, FeedSchedule>();

  friendships = new Map<string, Friendship>();

  friendshipPairIndex = new Map<string, string>();

  visits = new Map<string, Visit>();

  realmIdToWorldId = new Map<string, string>();

  playerProgress = new Map<string, PlayerProgress>();

  notifications = new Map<string, NotifyMessage>();

  visitKeys = new Set<string>();

  scheduleFireKeys = new Set<string>();

  inventory = new Map<string, InventoryItem>();

  transactions = new Map<string, Transaction>();

  orders = new Map<string, ShopOrder>();

  consumeLogs: ConsumeLog[] = [];

  settings = new Map<string, AccountSettings>();

  portraitJobs = new Map<string, PortraitJob>();

  shelterListings = new Map<string, ShelterListing>();

  orderKeys = new Set<string>();

  /** key = block_uid */
  nfcBlockBindings = new Map<string, NfcBlockBinding>();

  neighborGifts = new Map<string, NeighborGift>();

  neighborGiftKeys = new Set<string>();

  /** 运营后台配置（合作品牌、SKU） */
  platformConfig: PlatformConfig = defaultPlatformConfig();

  adminSessions?: Map<string, import("./adminAuth").AdminSession>;
}