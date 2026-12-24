import type { Friendship, World } from "./schema";

export class FriendshipError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "FriendshipError";
    this.code = code;
  }
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function friendshipPairKey(world_a: string, world_b: string): string {
  return pairKey(world_a, world_b);
}

export function createFriendRequest(
  requester: World,
  target: World,
): Friendship {
  if (requester.world_id === target.world_id) {
    throw new FriendshipError("self_friend");
  }
  return {
    friendship_id: `fr_${Math.random().toString(36).slice(2, 10)}`,
    world_id_a: requester.world_id,
    world_id_b: target.world_id,
    relation_status: "pending",
    permission: "visit_only",
    created_at: new Date().toISOString(),
    activated_at: null,
    revoked_at: null,
  };
}

export function acceptFriendship(friendship: Friendship): Friendship {
  if (friendship.relation_status !== "pending") {
    throw new FriendshipError("invalid_friend_state");
  }
  return {
    ...friendship,
    relation_status: "active",
    activated_at: new Date().toISOString(),
  };
}

export function friendshipActiveSince(friendship: Friendship): string {
  if (friendship.relation_status === "active") {
    return friendship.activated_at ?? friendship.created_at;
  }
  return friendship.created_at;
}

export function patchFriendshipLegacy(friendship: Friendship): Friendship {
  const base = { ...friendship };
  if (base.activated_at === undefined) {
    base.activated_at =
      base.relation_status === "active" ? base.created_at : null;
  }
  return base;
}

export function revokeFriendship(friendship: Friendship): Friendship {
  return {
    ...friendship,
    relation_status: "revoked",
    revoked_at: new Date().toISOString(),
  };
}

export function canVisit(
  friendship: Friendship | undefined,
  host_world_id: string,
  guest_world_id: string,
): boolean {
  if (!friendship || friendship.relation_status !== "active") {
    return false;
  }
  const ok =
    (friendship.world_id_a === host_world_id &&
      friendship.world_id_b === guest_world_id) ||
    (friendship.world_id_a === guest_world_id &&
      friendship.world_id_b === host_world_id);
  return ok;
}