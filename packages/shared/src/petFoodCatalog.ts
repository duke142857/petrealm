import type { Species } from "./schema";
import {
  BRAND_SLUG_ZH,
  CAT_FOOD_BRANDS_ZH,
  DOG_FOOD_BRANDS_ZH,
  brandSlug,
} from "./petFoodBrands";

export type FoodNutrientFocus = "coat" | "bone" | "muscle" | "balanced";

export interface FoodNutritionEffects {
  coat?: number;
  bone?: number;
  muscle?: number;
  mood_bonus?: number;
  health_bonus?: number;
}

export interface PetFoodSku {
  sku: string;
  brand_zh: string;
  product_zh: string;
  species: Species | "all";
  /** 静态默认；真上架看 platform_config.partner_food_listed */
  partner_listed: boolean;
  own_brand?: boolean;
  staple_free_feed?: boolean;
  price_cents: number;
  deliver_qty: number;
  focus: FoodNutrientFocus;
  effects: FoodNutritionEffects;
  ad_slot_id?: string;
}

const FOCUS_CYCLE: FoodNutrientFocus[] = [
  "coat",
  "bone",
  "muscle",
  "balanced",
];

function effectsForFocus(focus: FoodNutrientFocus): FoodNutritionEffects {
  switch (focus) {
    case "coat":
      return { coat: 7, mood_bonus: 2 };
    case "bone":
      return { bone: 7, muscle: 2 };
    case "muscle":
      return { muscle: 7, bone: 2 };
    default:
      return { coat: 3, bone: 3, muscle: 3, mood_bonus: 1 };
  }
}

function brandFoodSku(
  species: "dog" | "cat",
  brand_zh: string,
  index: number,
): PetFoodSku {
  const slug = brandSlug(brand_zh);
  const focus = FOCUS_CYCLE[index % FOCUS_CYCLE.length];
  const product_zh = species === "dog" ? "经典成犬粮" : "经典成猫粮";
  return {
    sku: `food_${species}_${slug}`,
    brand_zh,
    product_zh,
    species,
    partner_listed: false,
    price_cents: 2400 + (index % 6) * 250,
    deliver_qty: 5,
    focus,
    effects: effectsForFocus(focus),
    ad_slot_id: `partner_${species}_${slug}`,
  };
}

const OWN_BRAND: PetFoodSku[] = [
  {
    sku: "food_petrealm_staple",
    brand_zh: "宠·境",
    product_zh: "培方主粮",
    species: "all",
    own_brand: true,
    staple_free_feed: true,
    partner_listed: true,
    price_cents: 0,
    deliver_qty: 0,
    focus: "balanced",
    effects: {},
  },
  {
    sku: "food_petrealm_daily",
    brand_zh: "宠·境",
    product_zh: "日日粮",
    species: "all",
    own_brand: true,
    partner_listed: true,
    price_cents: 600,
    deliver_qty: 10,
    focus: "balanced",
    effects: { mood_bonus: 1 },
  },
  {
    sku: "food_petrealm_plus",
    brand_zh: "宠·境",
    product_zh: "均衡臻享粮",
    species: "all",
    own_brand: true,
    partner_listed: true,
    price_cents: 1500,
    deliver_qty: 10,
    focus: "balanced",
    effects: { coat: 2, bone: 2, muscle: 2, mood_bonus: 2 },
  },
];

const PARTNER_FOOD: PetFoodSku[] = [
  ...DOG_FOOD_BRANDS_ZH.map((b, i) => brandFoodSku("dog", b, i)),
  ...CAT_FOOD_BRANDS_ZH.map((b, i) => brandFoodSku("cat", b, i)),
];

/** 真名品牌目录；合作后才上架 */
export const PET_FOOD_CATALOG: PetFoodSku[] = [
  ...OWN_BRAND,
  ...PARTNER_FOOD,
];

/** 历史 SKU → 现行 SKU（库存 / 订单兼容） */
const SKU_ALIASES: Record<string, string> = {
  virtual_food: "food_petrealm_daily",
  virtual_food_lux: "food_petrealm_plus",
  royal_canin_coat: "food_dog_royal_canin",
  hills_science_diet: "food_dog_purina",
  orijen_original: "food_dog_orijen",
  acana_heritage: "food_dog_acana",
  purina_pro_plan_sport: "food_dog_purina",
  blue_buffalo_life: "food_dog_blue",
  instinct_raw_boost: "food_dog_instinct",
  royal_canin_indoor_cat: "food_cat_royal_canin",
  orijen_cat: "food_cat_orijen",
};

export function resolveFoodSku(sku: string): string {
  return SKU_ALIASES[sku] ?? sku;
}

export function getPetFoodSku(sku: string): PetFoodSku | undefined {
  const id = resolveFoodSku(sku);
  return PET_FOOD_CATALOG.find((f) => f.sku === id);
}

export function isStapleFreeFeed(sku?: string | null): boolean {
  if (!sku) {
    return true;
  }
  const def = getPetFoodSku(sku);
  return def?.staple_free_feed === true;
}

/** @deprecated 使用 shopFoodRows + platform_config */
export function shopListedFoodSkus(extraListed?: string[]): PetFoodSku[] {
  const extra = new Set(extraListed ?? []);
  return PET_FOOD_CATALOG.filter(
    (f) =>
      f.deliver_qty > 0 &&
      (f.own_brand || f.partner_listed || extra.has(f.sku)),
  );
}

export function foodSummaryZh(def: PetFoodSku): string {
  if (def.staple_free_feed) {
    return "管饱，不强调美毛强骨";
  }
  const parts: string[] = [];
  if (def.effects.coat) {
    parts.push(`毛发+${def.effects.coat}`);
  }
  if (def.effects.bone) {
    parts.push(`骨骼+${def.effects.bone}`);
  }
  if (def.effects.muscle) {
    parts.push(`肌肉体态+${def.effects.muscle}`);
  }
  if (parts.length === 0 && def.effects.mood_bonus) {
    parts.push("心情略好");
  }
  return parts.join(" · ") || "均衡";
}

export function speciesAllowsFood(
  def: PetFoodSku,
  species: Species,
): boolean {
  return def.species === "all" || def.species === species;
}

export function listPartnerFoodBrands(): {
  dog: string[];
  cat: string[];
  slugs: Record<string, string>;
} {
  return {
    dog: [...DOG_FOOD_BRANDS_ZH],
    cat: [...CAT_FOOD_BRANDS_ZH],
    slugs: { ...BRAND_SLUG_ZH },
  };
}