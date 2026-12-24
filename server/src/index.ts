import Fastify from "fastify";
import { patchWorldLegacy } from "@micropet/shared";
import { createContext } from "./context";
import { loadStore, saveStore } from "./persist";
import { registerRoutes } from "./routes";
import { tickSchedules } from "./routes/scheduleRoutes";
import { tickVisits } from "./routes/socialRoutes";
import { MemoryStore } from "./store";

const PORT = Number(process.env.PORT ?? 3780);

async function main() {
  const app = Fastify({ logger: true });
  const store = new MemoryStore();
  loadStore(store);
  reindexWorlds(store);
  const ctx = createContext(store);

  registerRoutes(app, ctx);

  setInterval(() => {
    tickVisits(ctx);
    tickSchedules(ctx);
    saveStore(store);
  }, 60_000);

  await app.listen({ port: PORT, host: "0.0.0.0" });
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