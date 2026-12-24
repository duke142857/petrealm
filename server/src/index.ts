import Fastify from "fastify";
import { createContext } from "./context";
import { loadStore } from "./persist";
import { registerRoutes } from "./routes";
import { MemoryStore } from "./store";

const PORT = Number(process.env.PORT ?? 3780);

async function main() {
  const app = Fastify({ logger: true });
  const store = new MemoryStore();
  loadStore(store);
  const ctx = createContext(store);

  registerRoutes(app, ctx);

  await app.listen({ port: PORT, host: "0.0.0.0" });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});