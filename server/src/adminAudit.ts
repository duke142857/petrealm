import { appendAdminAudit, type PlatformConfig } from "@petrealm/shared";
import type { AdminActor } from "./adminAuth";

export function recordAdminAudit(
  config: PlatformConfig,
  actor: AdminActor,
  action: string,
  detail: Record<string, unknown> = {},
): PlatformConfig {
  return appendAdminAudit(config, {
    at: new Date().toISOString(),
    actor_id: actor.actor_id,
    actor_role: actor.role,
    action,
    detail,
  });
}