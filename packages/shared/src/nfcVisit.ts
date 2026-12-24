import type { NfcBlockDef, Visit, VisitNfcAction } from "./schema";

/** 5.6.2 串门块上下文推断固定动作 */
export function resolveVisitNfcAction(
  block: NfcBlockDef,
  input: {
    has_pending_invite_for_host: boolean;
    guest_visit_in_progress: boolean;
  },
): VisitNfcAction {
  if (block.visit_nfc_action) {
    return block.visit_nfc_action;
  }
  if (block.block_category !== "visit_gate") {
    throw new Error("not_visit_block");
  }
  if (input.has_pending_invite_for_host) {
    return "accept";
  }
  if (input.guest_visit_in_progress) {
    return "return";
  }
  return "send";
}

export function findPendingInviteForHost(
  visits: Iterable<Visit>,
  host_world_id: string,
): Visit | null {
  for (const v of visits) {
    if (v.host_world_id === host_world_id && v.status === "invited") {
      return v;
    }
  }
  return null;
}

export function findGuestInProgressVisit(
  visits: Iterable<Visit>,
  guest_owner_world_id: string,
): Visit | null {
  for (const v of visits) {
    if (
      v.guest_owner_world_id === guest_owner_world_id &&
      (v.status === "in_progress" || v.status === "returning")
    ) {
      return v;
    }
  }
  return null;
}