import type { AccountSettings } from "@micropet/shared";

export function defaultSettings(owner_id: string): AccountSettings {
  return {
    owner_id,
    push_enabled: true,
    sound_muted_night: true,
    privacy_portrait_days: 180,
    memorial_mode_enabled: false,
  };
}