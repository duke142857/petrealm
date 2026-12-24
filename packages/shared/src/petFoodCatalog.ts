import type { Species } from "./schema";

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
  /** 货架展示（广告合作开灯）；false = 不在商城卖 */
  partner_listed: boolean;
  /** 自有粮，永远可买；基础喂等同此粮 */
  own_brand?: boolean;
  /** 不扣库存的基础链（小程序/顶面单击） */
  staple_free_feed?: boolean;
  price_cents: number;
  deliver_qty: number;
  focus: FoodNutrientFocus;
  effects: FoodNutritionEffects;
  ad_slot_id?: string;
}

/** 真名参照市面 SKU，上架由 `partner_listed` / 配置控制，非合作期默认下架 */
export const PET_FOOD_CATALOG: PetFoodSku[] = [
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
  {
    sku: "royal_canin_coat",
    brand_zh: "皇家 Royal Canin",
    product_zh: "贵宾美毛成犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 2800,
    deliver_qty: 5,
    focus: "coat",
    effects: { coat: 8, mood_bonus: 2 },
    ad_slot_id: "partner_royal_canin",
  },
  {
    sku: "hills_science_diet",
    brand_zh: "希尔思 Hill's",
    product_zh: "科学配方成犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 2600,
    deliver_qty: 5,
    focus: "balanced",
    effects: { coat: 3, bone: 4, muscle: 3, health_bonus: 2 },
    ad_slot_id: "partner_hills",
  },
  {
    sku: "orijen_original",
    brand_zh: "原始猎食渴望 Orijen",
    product_zh: "鸡肉鱼全犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 4200,
    deliver_qty: 4,
    focus: "muscle",
    effects: { muscle: 9, bone: 3, mood_bonus: 1 },
    ad_slot_id: "partner_orijen",
  },
  {
    sku: "acana_heritage",
    brand_zh: "爱肯拿 Acana",
    product_zh: "农场盛宴犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 3600,
    deliver_qty: 4,
    focus: "bone",
    effects: { bone: 8, muscle: 4, coat: 2 },
    ad_slot_id: "partner_acana",
  },
  {
    sku: "purina_pro_plan_sport",
    brand_zh: "冠能 Pro Plan",
    product_zh: "运动体能犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 2400,
    deliver_qty: 6,
    focus: "muscle",
    effects: { muscle: 7, bone: 2 },
    ad_slot_id: "partner_purina",
  },
  {
    sku: "blue_buffalo_life",
    brand_zh: "蓝氏 Blue Buffalo",
    product_zh: "生命保护系列犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 2700,
    deliver_qty: 5,
    focus: "coat",
    effects: { coat: 7, muscle: 2 },
    ad_slot_id: "partner_blue",
  },
  {
    sku: "instinct_raw_boost",
    brand_zh: "百利 Instinct",
    product_zh: "生鲜冻干涂层犬粮",
    species: "dog",
    partner_listed: false,
    price_cents: 3800,
    deliver_qty: 4,
    focus: "muscle",
    effects: { muscle: 8, coat: 3 },
    ad_slot_id: "partner_instinct",
  },
  {
    sku: "royal_canin_indoor_cat",
    brand_zh: "皇家 Royal Canin",
    product_zh: "室内成猫粮",
    species: "cat",
    partner_listed: false,
    price_cents: 2600,
    deliver_qty: 5,
    focus: "coat",
    effects: { coat: 7, bone: 2 },
    ad_slot_id: "partner_royal_canin_cat",
  },
  {
    sku: "orijen_cat",
    brand_zh: "原始猎食渴望 Orijen",
    product_zh: "六种鱼猫粮",
    species: "cat",
    partner_listed: false,
    price_cents: 4000,
    deliver_qty: 4,
    focus: "muscle",
    effects: { muscle: 8, coat: 3 },
    ad_slot_id: "partner_orijen_cat",
  },
];

const SKU_ALIASES: Record<string, string> = {
  virtual_food: "food_petrealm_daily",
  virtual_food_lux: "food_petrealm_plus",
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

/** 商城货架：自有品牌 + 已合作品牌；可被 env 额外点亮 */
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