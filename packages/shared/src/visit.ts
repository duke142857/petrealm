import type { Pet, Visit, VisitReturnPath, VisitStatus, World } from "./schema";
import { assertPetEnabled } from "./world";

const MIN_DURATION = 30;
const MAX_DURATION = 480;
const DEFAULT_DURATION = 120;

export class VisitError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "VisitError";
    this.code = code;
  }
}

function newVisitId(): string {
  return `visit_${Math.random().toString(36).slice(2, 10)}`;
}

export function clampVisitDuration(minutes: number): number {
  if (minutes < MIN_DURATION) {
    return MIN_DURATION;
  }
  if (minutes > MAX_DURATION) {
    return MAX_DURATION;
  }
  return minutes;
}

export function createVisitInvite(input: {
  host_world: World;
  guest_world: World;
  guest_pet: Pet;
  planned_duration_min?: number;
  idempotency_key: string;
}): Visit {
  const { host_world, guest_world, guest_pet, idempotency_key } = input;
  assertPetEnabled(host_world.host_mode);
  assertPetEnabled(guest_world.host_mode);
  if (!host_world.active_pet_id) {
    throw new VisitError("host_no_active_pet");
  }
  if (guest_pet.status === "dead") {
    throw new VisitError("guest_pet_dead");
  }
  if (guest_pet.owner_id !== guest_world.owner_id) {
    throw new VisitError("guest_pet_mismatch");
  }
  if (!host_world.device_online || !guest_world.device_online) {
    throw new VisitError("device_offline");
  }
  const now = new Date().toISOString();
  return {
    visit_id: newVisitId(),
    host_world_id: host_world.world_id,
    guest_pet_id: guest_pet.pet_id,
    guest_owner_world_id: guest_world.world_id,
    status: "invited",
    start_time: now,
    planned_duration_min: clampVisitDuration(
      input.planned_duration_min ?? DEFAULT_DURATION,
    ),
    return_path: null,
    actual_return_time: null,
    idempotency_key,
  };
}

export function acceptVisit(visit: Visit): Visit {
  if (visit.status !== "invited") {
    throw new VisitError("invalid_visit_state");
  }
  return {
    ...visit,
    status: "in_progress",
    start_time: new Date().toISOString(),
  };
}

export function beginReturn(visit: Visit, path: VisitReturnPath): Visit {
  if (visit.status !== "in_progress" && visit.status !== "invited") {
    throw new VisitError("invalid_visit_state");
  }
  return {
    ...visit,
    status: "returning",
    return_path: path,
  };
}

export function completeVisit(
  visit: Visit,
  path: VisitReturnPath,
): Visit {
  const terminal: VisitStatus =
    path === "timeout" ? "timeout" : "returned";
  return {
    ...visit,
    status: terminal,
    return_path: path,
    actual_return_time: new Date().toISOString(),
  };
}

export function failVisit(visit: Visit, reason: "revoked"): Visit {
  return {
    ...visit,
    status: "failed",
    return_path: reason === "revoked" ? "reminder" : "timeout",
    actual_return_time: new Date().toISOString(),
  };
}

export function visitShouldAutoReturn(visit: Visit, nowMs: number): boolean {
  if (visit.status !== "in_progress") {
    return false;
  }
  const start = new Date(visit.start_time).getTime();
  return nowMs - start >= visit.planned_duration_min * 60_000;
}

export function applyVisitToWorlds(
  visit: Visit,
  host: World,
  guestOwner: World,
  phase: "start" | "end",
): { host: World; guestOwner: World } {
  const now = new Date().toISOString();
  if (phase === "start" && visit.status === "in_progress") {
    const visiting = host.visiting_pet_ids.includes(visit.guest_pet_id)
      ? host.visiting_pet_ids
      : [...host.visiting_pet_ids, visit.guest_pet_id];
    return {
      host: {
        ...host,
        visiting_pet_ids: visiting,
        sync_version: host.sync_version + 1,
        updated_at: now,
      },
      guestOwner: {
        ...guestOwner,
        sync_version: guestOwner.sync_version + 1,
        updated_at: now,
      },
    };
  }
  if (phase === "end") {
    return {
      host: {
        ...host,
        visiting_pet_ids: host.visiting_pet_ids.filter(
          (id) => id !== visit.guest_pet_id,
        ),
        sync_version: host.sync_version + 1,
        updated_at: now,
      },
      guestOwner: {
        ...guestOwner,
        sync_version: guestOwner.sync_version + 1,
        updated_at: now,
      },
    };
  }
  return { host, guestOwner };
}