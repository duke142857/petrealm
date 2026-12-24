import Fastify from "fastify";
import { patchWorldLegacy, seedDefaultShelter } from "@micropet/shared";
import { createContext } from "./context";
import { closePool, databaseUrl } from "./db/pool";
import { loadStoreAuto, saveStoreAuto } from "./persistPg";
import { registerRoutes } from "./routes";
import { tickSchedules } from "./routes/scheduleRoutes";
import { tickVisits } from "./routes/socialRoutes";
import { MemoryStore } from "./store";

const PORT = Number(process.env.PORT ?? 3780);

async function main() {
  const app = Fastify({ logger: true });
  app.log.info({ database: databaseUrl().replace(/:[^:@]+@/, ":****@") }, "postgres");
  const store = new MemoryStore();
  try {
    await loadStoreAuto(store);
  } catch (err) {
    console.error(
      "无法连接 Postgres，请先执行: npm run db:up",
      err,
    );
    process.exit(1);
  }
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

  const shutdown = async () => {
    await saveStoreAuto(store);
    await closePool();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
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