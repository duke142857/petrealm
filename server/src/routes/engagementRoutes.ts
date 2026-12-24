import {
  SCHEMA_VERSION,
  ONBOARDING_TASKS,
  buildShareCard,
  canClaimTask,
  claimOnboarding,
  detectCelebration,
  onboardingDayIndex,
  recomputeAchievements,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { computeRhythmForAccount } from "../rhythmHelper";
import { listNotifications } from "../notify";
import { ensureProgress } from "../progress";
import { getWorldForOwner } from "../worldHelpers";

export function registerEngagementRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/engagement/state", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const pack = getWorldForOwner(ctx.store, account_id);
    if (!pack) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const pet = pack.world.active_pet_id
      ? ctx.store.pets.get(pack.world.active_pet_id) ?? null
      : null;
    const now = new Date();
    const rhythm = computeRhythmForAccount(
      ctx.store,
      account_id,
      pack.world,
      pet,
      undefined,
      now,
    );
    const celebration = detectCelebration(
      now,
      pet?.birthday_mmdd ?? null,
      pack.world.host_mode === "bare_host",
    );
    let progress = ensureProgress(ctx.store, account_id);
    progress = recomputeAchievements(progress, pet);
    ctx.store.playerProgress.set(account_id, progress);
    const dayIndex = onboardingDayIndex(progress.created_at, now);
    const hasSchedule = [...ctx.store.schedules.values()].some(
      (s) => s.pet_id === pet?.pet_id && s.enabled,
    );
    const tasks = ONBOARDING_TASKS.map((task) => ({
      ...task,
      claimable: canClaimTask(
        progress,
        task,
        dayIndex,
        pet?.name_cognition ?? 0,
        hasSchedule,
      ),
      claimed: Boolean(progress.onboarding_flags[task.flag_key]),
    }));
    const share_card = pet
      ? buildShareCard(pet, pack.world.weather_cache, null)
      : null;
    const notifications = listNotifications(ctx.store, account_id);
    ctx.persist();
    return {
      rhythm,
      celebration,
      progress,
      onboarding: { day_index: dayIndex, tasks },
      share_card,
      notifications,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{ Body: { flag_key: string } }>(
    "/api/v1/onboarding/claim",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const flag_key = req.body?.flag_key;
      const task = ONBOARDING_TASKS.find((t) => t.flag_key === flag_key);
      if (!task) {
        return reply.code(400).send({ error: "unknown_task" });
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      const pet = pack.world.active_pet_id
        ? ctx.store.pets.get(pack.world.active_pet_id) ?? null
        : null;
      const now = new Date();
      const progress = ensureProgress(ctx.store, account_id);
      const dayIndex = onboardingDayIndex(progress.created_at, now);
      const hasSchedule = [...ctx.store.schedules.values()].some(
        (s) => s.pet_id === pet?.pet_id && s.enabled,
      );
      if (
        !canClaimTask(
          progress,
          task,
          dayIndex,
          pet?.name_cognition ?? 0,
          hasSchedule,
        )
      ) {
        return reply.code(400).send({ error: "task_not_ready" });
      }
      const next = claimOnboarding(progress, task);
      ctx.store.playerProgress.set(account_id, next);
      ctx.persist();
      return { progress: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post("/api/v1/share/mark", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const progress = ensureProgress(ctx.store, account_id);
    const next = {
      ...progress,
      share_count: progress.share_count + 1,
      onboarding_flags: {
        ...progress.onboarding_flags,
        onboard_d5_action: true,
      },
    };
    ctx.store.playerProgress.set(account_id, recomputeAchievements(next, null));
    ctx.persist();
    return { progress: next, schema_version: SCHEMA_VERSION };
  });

  app.get("/api/v1/notifications", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    return {
      notifications: listNotifications(ctx.store, account_id),
      schema_version: SCHEMA_VERSION,
    };
  });
}