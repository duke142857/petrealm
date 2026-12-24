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

export interface PetFlags {
  hunger_alert?: boolean;
  owner_near?: boolean;
  natural_farewell?: boolean;
  walk_done_today?: boolean;
  outdoor_potty_credit?: boolean;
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
  created_at: string;
}

export interface World {
  world_id: string;
  owner_id: string;
  device_id: string | null;
  host_mode: HostMode;
  display_mode: DisplayMode;
  active_pet_id: string | null;
  family_pet_ids: string[];
  sync_version: number;
  updated_at: string;
  ambient_config: Record<string, unknown>;
  weather_cache: WeatherCache | null;
  gps_city: string | null;
}

export interface WeatherCache {
  temp_c: number;
  icon: string;
  fetched_at: string;
}

export interface FeedSchedule {
  schedule_id: string;
  pet_id: string;
  hour: number;
  minute: number;
  weekdays: number[];
  enabled: boolean;
}

export interface Visit {
  visit_id: string;
  host_world_id: string;
  guest_pet_id: string;
  status: "active" | "ended";
  planned_minutes: number;
  started_at: string;
}

export interface Account {
  account_id: string;
  open_id: string;
  created_at: string;
}