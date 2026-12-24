import {
  applyShakeMotion,
  detectCelebration,
  mergePetState,
  readFeedFeedback,
  readMotionAccum,
  resolveExternalSoundVocal,
  SCHEMA_VERSION,
  writeMotionAccum,
  type ExternalSoundEvent,
  type MotionSample,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import type { AppContext } from "../context";
import type { Pet } from "@petrealm/shared";
import { markDeviceOnline } from "../worldHelpers";
import { computeRhythmForAccount } from "../rhythmHelper";

export function registerDeviceRoutes(app: FastifyInstance, ctx: AppContext) {
  app.post<{
    Body: {
      device_id: string;
      device_token?: string;
      pet: Partial<Pet>;
      motion?: MotionSample;
      sound_event?: ExternalSoundEvent;
      /** 环境光 lx，可选；5.25 感光 */
      als_lux?: number;
    };
  }>("/api/v1/device/heartbeat", async (req, reply) => {
    const device_id = req.body?.device_id?.trim();
    if (!device_id) {
      return reply.code(400).send({ error: "device_id_required" });
    }
    const owner_id = ctx.store.deviceTokens.get(device_id);
    if (!owner_id) {
      return reply.code(403).send({ error: "device_unbound" });
    }
    const world_id = ctx.store.ownerToWorldId.get(owner_id);
    if (!world_id) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const world = ctx.store.worlds.get(world_id)!;
    if (!world.active_pet_id) {
      return {
        world,
        pet: null,
        schema_version: SCHEMA_VERSION,
      };
    }
    let cloudPet = ctx.store.pets.get(world.active_pet_id)!;
  let motionDisplay = world.device_motion;
  if (req.body.motion && cloudPet.status !== "dead") {
    const accum = readMotionAccum(world);
    const motionResult = applyShakeMotion(
      cloudPet,
      req.body.motion,
      accum,
    );
    cloudPet = motionResult.pet;
    motionDisplay = motionResult.motion;
    ctx.store.worlds.set(world_id, {
      ...world,
      device_motion: motionDisplay,
      ambient_config: writeMotionAccum(
        world.ambient_config,
        motionResult.shake_accum_sec,
      ),
    });
  }
    const devicePet = { ...cloudPet, ...req.body.pet } as Pet;
    const merged = mergePetState(devicePet, cloudPet);
    ctx.store.pets.set(merged.pet_id, merged);
    markDeviceOnline(ctx.store, device_id, true);
    const liveWorld = ctx.store.worlds.get(world_id)!;
    const now = new Date();
    const rhythm = computeRhythmForAccount(
      ctx.store,
      owner_id,
      liveWorld,
      merged,
      req.body.als_lux,
      now,
    );
    const celebration = detectCelebration(
      now,
      merged.birthday_mmdd,
      liveWorld.host_mode === "bare_host",
    );
    const nowHb = new Date();
    const feed_feedback = readFeedFeedback(liveWorld.ambient_config, nowHb);
    let sound_response = null;
    if (req.body.sound_event && merged.status !== "dead") {
      sound_response = resolveExternalSoundVocal(
        merged.species,
        req.body.sound_event,
      );
    }
    ctx.persist();
    return {
      world: liveWorld,
      pet: merged,
      target_state: merged.status,
      rhythm,
      celebration,
      motion: liveWorld.device_motion,
      feed_feedback,
      sound_response,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get<{ Querystring: { device_id: string } }>(
    "/api/v1/device/desired",
    async (req, reply) => {
      const device_id = req.query.device_id;
      const owner_id = ctx.store.deviceTokens.get(device_id);
      if (!owner_id) {
        return reply.code(403).send({ error: "device_unbound" });
      }
      const world_id = ctx.store.ownerToWorldId.get(owner_id)!;
      const world = ctx.store.worlds.get(world_id)!;
      const pet = world.active_pet_id
        ? ctx.store.pets.get(world.active_pet_id)
        : null;
      const now = new Date();
      const rhythm = computeRhythmForAccount(
        ctx.store,
        owner_id,
        world,
        pet ?? null,
        undefined,
        now,
      );
      const celebration = detectCelebration(
        now,
        pet?.birthday_mmdd ?? null,
        world.host_mode === "bare_host",
      );
      const nowDesired = new Date();
      const feed_feedback = readFeedFeedback(world.ambient_config, nowDesired);
      return {
        host_mode: world.host_mode,
        display_mode: world.display_mode,
        weather: world.weather_cache,
        visiting_pet_ids: world.visiting_pet_ids,
        pet,
        rhythm,
        celebration,
        motion: world.device_motion,
        feed_feedback,
        schema_version: SCHEMA_VERSION,
      };
    },
  );
}