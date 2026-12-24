import assert from "node:assert/strict";
import {
  getPetFoodSku,
  shopListedFoodSkus,
  isStapleFreeFeed,
} from "./petFoodCatalog";

assert.equal(isStapleFreeFeed(null), true);
const shelf = shopListedFoodSkus();
assert.ok(shelf.every((f) => f.own_brand || f.partner_listed));
assert.ok(
  !shopListedFoodSkus().some((f) => f.sku === "orijen_original"),
);

const withPartner = shopListedFoodSkus(["food_dog_orijen"]);
assert.ok(withPartner.some((f) => f.sku === "food_dog_orijen"));

const orijen = getPetFoodSku("orijen_original");
assert.ok(orijen?.sku === "food_dog_orijen");
assert.ok(
  (orijen?.effects.muscle ?? 0) + (orijen?.effects.coat ?? 0) > 0,
);

console.log("petFoodCatalog.test ok");