import {
  SCHEMA_VERSION,
  applyFeed,
  FeedRejectedError,
  createFeedSchedule,
  scheduleMatches,
  simulatePet,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { getWorldForOwner } from "../worldHelpers";

export function registerScheduleRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/schedules", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const petIds = new Set(pack.world.family_pet_ids);
    const schedules = [...ctx.store.schedules.values()].filter((s) =>
      petIds.has(s.pet_id),
    );
    return { schedules, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: { pet_id: string; hour: number; minute: number; weekdays?: number[] };
  }>("/api/v1/schedules", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { pet_id, hour, minute, weekdays } = req.body ?? {};
    const pet = ctx.store.pets.get(pet_id!);
    if (!pet || pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    const schedule = createFeedSchedule({
      pet_id: pet_id!,
      hour: hour ?? 8,
      minute: minute ?? 0,
      weekdays,
    });
    ctx.store.schedules.set(schedule.schedule_id, schedule);
    ctx.persist();
    return { schedule, schema_version: SCHEMA_VERSION };
  });

  app.post<{ Body: { schedule_id: string; enabled: boolean } }>(
    "/api/v1/schedules/toggle",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const schedule = ctx.store.schedules.get(req.body?.schedule_id!);
      if (!schedule) {
        return reply.code(404).send({ error: "not_found" });
      }
      const pet = ctx.store.pets.get(schedule.pet_id);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(403).send({ error: "forbidden" });
      }
      const next = { ...schedule, enabled: Boolean(req.body?.enabled) };
      ctx.store.schedules.set(schedule.schedule_id, next);
      ctx.persist();
      return { schedule: next, schema_version: SCHEMA_VERSION };
    },
  );
}

export function tickSchedules(ctx: AppContext): void {
  const now = new Date();
  for (const schedule of ctx.store.schedules.values()) {
    const pet = ctx.store.pets.get(schedule.pet_id);
    if (!pet || pet.status === "dead") {
      continue;
    }
    const world_id = ctx.store.ownerToWorldId.get(pet.owner_id);
    if (!world_id) {
      continue;
    }
    const world = ctx.store.worlds.get(world_id);
    if (!world || world.host_mode === "bare_host") {
      continue;
    }
    if (!scheduleMatches(schedule, now, world.timezone_offset_min)) {
      continue;
    }
    const fireKey = `${schedule.schedule_id}:${now.toISOString().slice(0, 16)}`;
    if (ctx.store.scheduleFireKeys.has(fireKey)) {
      continue;
    }
    const event_id = `sch_${fireKey}`;
    if (ctx.store.feedEvents.has(event_id)) {
      continue;
    }
    let fed;
    try {
      fed = applyFeed(pet, "schedule", {
        timezone_offset_min: world.timezone_offset_min,
      });
    } catch (e) {
      if (e instanceof FeedRejectedError) {
        ctx.store.scheduleFireKeys.add(fireKey);
        continue;
      }
      throw e;
    }
    let nextPet = simulatePet(fed.pet, world, { afterFeed: true });
    ctx.store.pets.set(pet.pet_id, nextPet);
    ctx.store.feedEvents.add(event_id);
    ctx.store.scheduleFireKeys.add(fireKey);
  }
}