/** 与 6.5、PRD 元数据对齐 */
export const SCHEMA_VERSION = 1;

export type HostMode = "bare_host" | "pet_enabled";

export type DisplayMode = "pet" | "ambient";

export type PetStatus =
  | "healthy"
  | "cold"
  | "hot"
  | "sick_mild"
  | "sick_moderate"
  | "sick_severe"
  | "recovering"
  | "dead";

export type Species = "cat" | "dog";

export type RealAge =
  | "juvenile"
  | "young"
  | "adult"
  | "senior"
  | "geriatric";

export type FeedSource = "app" | "touch" | "schedule" | "nfc_block";

export type CleanMode = "full" | "litter" | "shed";

export type DeathCause =
  | "neglect"
  | "natural_aging"
  | "shelter_euthanasia"
  | "other";

export type PendingDeathCause = "none" | "neglect" | "natural_aging";

/** 摇晃导致晕厥表现档位，方块动画与小程序共用 */
export type DizzinessTier = "none" | "mild" | "moderate" | "severe";

/** 5.11.4 品牌粮滋养：毛发亮泽 / 骨骼 / 肌肉体态 */
export interface NutritionCare {
  coat: number;
  bone: number;
  muscle: number;
}

export interface PetFlags {
  hunger_alert?: boolean;
  owner_near?: boolean;
  natural_farewell?: boolean;
  walk_done_today?: boolean;
  outdoor_potty_credit?: boolean;
  dizzy_tier?: DizzinessTier;
  dizzy_stagger?: number;
  /** 5.11.3 分餐：当地日历日 YYYY-MM-DD */
  meal_day?: string;
  meals_today?: number;
  last_meal_at?: string;
}

/** 设备上报的单次运动采样，固件加速度计换算后传入 */
export interface MotionSample {
  /** 0–1，当前摇动强度 */
  intensity: number;
  /** 自上次心跳以来采样窗口秒数 */
  window_sec: number;
  /** 是否判定为持续摇晃 */
  shaking: boolean;
}

/** 下发方块的表现状态 */
export interface MotionDisplayState {
  tier: DizzinessTier;
  stagger: number;
  sway_icon: "none" | "dizzy_stars" | "collapse";
  sound_cue: "none" | "whimper" | "thud";
}

export interface PetOutfit {
  body?: string;
  head?: string;
}

export interface Pet {
  pet_id: string;
  species: Species;
  breed: string;
  entitlement: "breed_sku" | "offspring_bind" | "shelf_adopt" | "gift_transfer" | "shelter_campaign";
  entitlement_ref: string;
  name: string;
  aliases: string[];
  real_age: RealAge;
  age_days: number;
  health: number;
  hunger: number;
  thirst: number;
  water_bowl_level: number;
  hygiene: number;
  litter_fill: number;
  litter_stock: number;
  shed_accum: number;
  waste_pending: number;
  mood: number;
  status: PetStatus;
  sick_days: number;
  name_cognition: number;
  cognition_peak: number;
  command_proficiency: Record<string, number>;
  outfit: PetOutfit;
  outfit_warmth: number;
  severe_unmed_days: number;
  status_streak_days: number;
  hunger_low_hours: number;
  pending_death_cause: PendingDeathCause;
  feed_count: number;
  owner_id: string;
  birthday_mmdd: string;
  created_at: string;
  died_at?: string;
  transfer_count: number;
  cooldown_until: string | null;
  lifespan_cap_days: number;
  care_score: number;
  /** 品牌粮带来的长期护理维度（自有基础粮不提升） */
  nutrition_care?: NutritionCare;
  portrait_url: string | null;
  flags: PetFlags;
}

export interface Tombstone {
  tombstone_id: string;
  pet_id: string;
  owner_id: string;
  survived_days: number;
  feed_count: number;
  cognition_peak: number;
  cause_of_death: DeathCause;
  portrait_source: "default" | "uploaded";
  portrait_snapshot: string | null;
  memorial_eligible: boolean;
  created_at: string;
}

export interface World {
  world_id: string;
  owner_id: string;
  /** 6–10 位对外 ID，好友搜索用 */
  /** 对外「宠·境 ID」；工程字段 realm = 境 */
  realm_id: string;
  device_id: string | null;
  host_mode: HostMode;
  display_mode: DisplayMode;
  active_pet_id: string | null;
  family_pet_ids: string[];
  visiting_pet_ids: string[];
  device_online: boolean;
  last_device_seen_at: string | null;
  sync_version: number;
  updated_at: string;
  ambient_config: Record<string, unknown>;
  weather_cache: WeatherCache | null;
  gps_city: string | null;
  timezone_offset_min: number;
  memorial_pet_id: string | null;
  device_motion: MotionDisplayState | null;
}

export interface WeatherCache {
  temp_c: number;
  icon: string;
  fetched_at: string;
  /** 当地日出 HH:mm（5.25 背光） */
  sunrise_local?: string;
  /** 当地日落 HH:mm */
  sunset_local?: string;
}

export interface FeedSchedule {
  schedule_id: string;
  pet_id: string;
  hour: number;
  minute: number;
  weekdays: number[];
  enabled: boolean;
}

export type VisitStatus =
  | "invited"
  | "in_progress"
  | "returning"
  | "returned"
  | "failed"
  | "timeout";

export type VisitReturnPath = "voice_call" | "reminder" | "timeout";

export interface Visit {
  visit_id: string;
  host_world_id: string;
  guest_pet_id: string;
  guest_owner_world_id: string;
  status: VisitStatus;
  start_time: string;
  planned_duration_min: number;
  return_path: VisitReturnPath | null;
  actual_return_time: string | null;
  idempotency_key: string;
}

export type FriendshipStatus = "pending" | "active" | "revoked";

export interface Friendship {
  friendship_id: string;
  world_id_a: string;
  world_id_b: string;
  relation_status: FriendshipStatus;
  permission: "visit_only" | "visit_and_foster";
  created_at: string;
  /** 境邻关系生效（同意）时间；赠礼冷却用 */
  activated_at: string | null;
  revoked_at: string | null;
}

export type AchievementId =
  | "breed_catalog"
  | "feed_streak_7"
  | "walk_week_done"
  | "clean_master"
  | "first_medicine"
  | "cognition_30"
  | "share_once";

export interface PlayerProgress {
  owner_id: string;
  unlocked_achievements: AchievementId[];
  onboarding_flags: Record<string, boolean>;
  virtual_food_bonus: number;
  outfit_trial_until: string | null;
  decoration_fragments: number;
  share_count: number;
  feed_streak_days: number;
  last_feed_ymd: string | null;
  clean_count: number;
  medicine_count: number;
  created_at: string;
}

export interface NotifyMessage {
  notify_id: string;
  owner_id: string;
  kind: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
}

export interface ShareCardPayload {
  pet_name: string;
  species: Species;
  breed: string;
  real_age: RealAge;
  mood: number;
  mood_line: string;
  weather_icon: string | null;
  temp_c: number | null;
  milestone: string | null;
}

export interface Account {
  account_id: string;
  open_id: string;
  created_at: string;
  deleted_at: string | null;
}

export type InventoryItemType =
  | "food"
  | "medicine"
  | "nutrition"
  | "training_snack"
  | "prop_block"
  | "outfit"
  | "scene"
  | "base_shell"
  | "litter";

export interface InventoryItem {
  inventory_id: string;
  owner_id: string;
  item_type: InventoryItemType;
  item_sku: string;
  quantity: number;
  acquired_at: string;
  expires_at: string | null;
}

export type TransactionType =
  | "topup"
  | "purchase"
  | "transfer"
  | "commission"
  | "refund";

export type TransactionStatus =
  | "pending"
  | "paid"
  | "delivered"
  | "settled"
  | "refunded"
  | "failed";

export interface Transaction {
  txn_id: string;
  owner_id: string;
  type: TransactionType;
  ref_id: string;
  amount_cents: number;
  currency: string;
  commission_rate: number;
  commission_amount: number;
  status: TransactionStatus;
  idempotency_key: string;
  created_at: string;
  settled_at: string | null;
}

export interface ShopOrder {
  order_id: string;
  owner_id: string;
  sku: string;
  amount_cents: number;
  status: "pending" | "paid" | "delivered" | "failed";
  idempotency_key: string;
  wechat_prepay_id: string | null;
  created_at: string;
  paid_at: string | null;
}

export type NeighborGiftStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "cancelled"
  | "expired";

/** 境邻赠礼 5.32.2 */
export interface NeighborGift {
  gift_id: string;
  friendship_id: string;
  from_owner_id: string;
  to_owner_id: string;
  from_world_id: string;
  to_world_id: string;
  item_sku: string;
  item_type: InventoryItemType;
  quantity: number;
  status: NeighborGiftStatus;
  created_at: string;
  expires_at: string;
  resolved_at: string | null;
  idempotency_key: string;
}

export interface ConsumeLog {
  log_id: string;
  pet_id: string;
  action: "feed" | "medicine" | "train" | "gift_send" | "gift_recv";
  item_sku: string;
  qty: number;
  source: "block" | "app" | "schedule" | "neighbor_gift";
  ts: string;
}

export interface AccountSettings {
  owner_id: string;
  push_enabled: boolean;
  sound_muted_night: boolean;
  privacy_portrait_days: number;
  memorial_mode_enabled: boolean;
}

export interface RemoteGameConfig {
  etag: string;
  life_scale: number;
  visit_default_min: number;
  transfer_max: number;
  commission_rate: number;
  cooldown_days_after_transfer: number;
  severe_neglect_death_days: number;
  hunger_sick_hours: number;
}

export interface PortraitJob {
  job_id: string;
  pet_id: string;
  owner_id: string;
  status: "queued" | "done" | "failed";
  source_image_url: string | null;
  result_url: string | null;
  created_at: string;
}

export interface ShelterListing {
  listing_id: string;
  pet_id: string;
  species: Species;
  breed: string;
  display_name: string;
  campaign_ref: string;
  listed_at: string;
}

export type NfcBlockCategory =
  | "food_deluxe"
  | "medicine"
  | "toy"
  | "train"
  | "scene"
  | "collector"
  | "litter"
  | "visit_gate";

export type VisitNfcAction = "send" | "accept" | "return";

export interface NfcBlockDef {
  block_uid: string;
  item_sku: string;
  feed_bonus: number;
  label: string;
  block_category: NfcBlockCategory;
  /** 块在这一方宠·境里的分工文案（5.12.5） */
  role_hint: string;
  /** 串门门牌块固定动作；缺省由服务端按待邀约/做客态推断（5.6.2） */
  visit_nfc_action?: VisitNfcAction;
}

/** 一块 UID 只属一方宠·境；一方宠·境可绑多块；5.12.4 */
export interface NfcBlockBinding {
  block_uid: string;
  world_id: string;
  owner_id: string;
  block_sku: string;
  block_category: NfcBlockCategory;
  label: string;
  bound_at: string;
}