/** 合作品牌上架：环境变量 FOOD_PARTNERS_LISTED=sku1,sku2 或在 config 下发 */
export function extraListedPartnerFoods(): string[] {
  const raw = process.env.FOOD_PARTNERS_LISTED?.trim();
  if (!raw) {
    return [];
  }
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}