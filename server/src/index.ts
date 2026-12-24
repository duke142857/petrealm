import Fastify from "fastify";
import { patchWorldLegacy, seedDefaultShelter } from "@micropet/shared";
import { createContext } from "./context";
import { loadStoreAuto, saveStoreAuto } from "./persistPg";
import { registerRoutes } from "./routes";
import { tickSchedules } from "./routes/scheduleRoutes";
import { tickVisits } from "./routes/socialRoutes";
import { MemoryStore } from "./store";

const PORT = Number(process.env.PORT ?? 3780);

async function main() {
  const app = Fastify({ logger: true });
  const store = new MemoryStore();
  await loadStoreAuto(store);
  reindexWorlds(store);
  seedShelterIfEmpty(store);
  const ctx = createContext(store);

  registerRoutes(app, ctx);

  setInterval(() => {
    tickVisits(ctx);
    tickSchedules(ctx);
    void saveStoreAuto(store);
  }, 60_000);

  await app.listen({ port: PORT, host: "0.0.0.0" });
}

function seedShelterIfEmpty(store: MemoryStore): void {
  if (store.shelterListings.size > 0) {
    return;
  }
  for (const row of seedDefaultShelter()) {
    store.shelterListings.set(row.listing.listing_id, row.listing);
    store.pets.set(row.pet.pet_id, row.pet);
  }
}

function reindexWorlds(store: MemoryStore): void {
  for (const [world_id, world] of store.worlds.entries()) {
    const patched = patchWorldLegacy(world);
    store.worlds.set(world_id, patched);
    store.micropetIdToWorldId.set(patched.micropet_id, world_id);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});