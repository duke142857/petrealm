import type { RemoteGameConfig } from "./schema";

const BASE: RemoteGameConfig = {
  etag: "cfg_v1",
  life_scale: 12,
  visit_default_min: 120,
  transfer_max: 3,
  commission_rate: 0.08,
  cooldown_days_after_transfer: 7,
  severe_neglect_death_days: 5,
  hunger_sick_hours: 6,
};

// owner_id 分桶 -> life_scale 10–14 灰度
export function resolveGameConfig(owner_id: string): RemoteGameConfig {
  const bucket = hashOwner(owner_id) % 5;
  const life_scale = 10 + bucket;
  return {
    ...BASE,
    life_scale,
    etag: `cfg_${life_scale}_${BASE.etag}`,
  };
}

function hashOwner(owner_id: string): number {
  let h = 0;
  for (let i = 0; i < owner_id.length; i += 1) {
    h = (h * 31 + owner_id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}