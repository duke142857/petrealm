import assert from "node:assert/strict";
import {
  BRAND_SLUG_ZH,
  CAT_FOOD_BRANDS_ZH,
  DOG_FOOD_BRANDS_ZH,
  brandSlug,
} from "./petFoodBrands";
import { PET_FOOD_CATALOG } from "./petFoodCatalog";

for (const b of DOG_FOOD_BRANDS_ZH) {
  assert.ok(BRAND_SLUG_ZH[b], `dog brand slug: ${b}`);
  assert.ok(brandSlug(b));
}
for (const b of CAT_FOOD_BRANDS_ZH) {
  assert.ok(BRAND_SLUG_ZH[b], `cat brand slug: ${b}`);
}

const partner = PET_FOOD_CATALOG.filter((f) => !f.own_brand);
assert.equal(partner.length, DOG_FOOD_BRANDS_ZH.length + CAT_FOOD_BRANDS_ZH.length);
assert.ok(partner.every((f) => f.partner_listed === false));

console.log("petFoodBrands.test ok");