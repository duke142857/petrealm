import {
  adoptShelterPet,
  attachPetToWorld,
  SCHEMA_VERSION,
} from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { getWorldForOwner } from "../worldHelpers";

export function registerShelterRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/shelter/listings", async () => ({
    listings: [...ctx.store.shelterListings.values()],
    schema_version: SCHEMA_VERSION,
  }));

  app.post<{ Body: { listing_id: string } }>(
    "/api/v1/shelter/adopt",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const listing = ctx.store.shelterListings.get(req.body?.listing_id!);
      if (!listing) {
        return reply.code(404).send({ error: "listing_not_found" });
      }
      const poolPet = ctx.store.pets.get(listing.pet_id);
      if (!poolPet || poolPet.owner_id !== "shelter_pool") {
        return reply.code(409).send({ error: "listing_taken" });
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (pack.world.family_pet_ids.length >= 3) {
        return reply.code(400).send({ error: "family_full" });
      }
      const adopted = adoptShelterPet(poolPet, account_id, listing);
      ctx.store.pets.set(adopted.pet_id, adopted);
      ctx.store.shelterListings.delete(listing.listing_id);
      const nextWorld = attachPetToWorld(pack.world, adopted.pet_id);
      ctx.store.worlds.set(pack.world_id, nextWorld);
      ctx.persist();
      return {
        pet: adopted,
        world: nextWorld,
        schema_version: SCHEMA_VERSION,
      };
    },
  );
}