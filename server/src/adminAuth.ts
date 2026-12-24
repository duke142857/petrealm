import {
  adminRoleHas,
  type AdminPermission,
  type AdminRole,
  type AdminUserRecord,
} from "@petrealm/shared";
import type { FastifyRequest, FastifyReply } from "fastify";
import type { AppContext } from "./context";
import { hashAdminSecret } from "./adminHash";

export function adminSecret(): string {
  return process.env.ADMIN_SECRET?.trim() || "petrealm-admin-dev";
}

export interface AdminActor {
  actor_id: string;
  role: AdminRole;
  display_name: string;
}

export interface AdminSession {
  token: string;
  expires_at: number;
  actor: AdminActor;
}

export function issueAdminToken(): string {
  return `adm_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function bootstrapSuperActor(): AdminActor {
  return {
    actor_id: "bootstrap_super",
    role: "super",
    display_name: "Super (ADMIN_SECRET)",
  };
}

export function authenticateAdminLogin(
  ctx: AppContext,
  username: string | undefined,
  secret: string,
): AdminActor | null {
  const trimmed = secret.trim();
  if (!trimmed) {
    return null;
  }
  if (!username?.trim()) {
    if (trimmed === adminSecret()) {
      return bootstrapSuperActor();
    }
    return null;
  }
  const user = ctx.store.platformConfig.admin_users.find(
    (u) => u.user_id === username.trim() && !u.disabled,
  );
  if (!user) {
    return null;
  }
  if (user.secret_sha256 !== hashAdminSecret(trimmed)) {
    return null;
  }
  return {
    actor_id: user.user_id,
    role: user.role,
    display_name: user.display_name,
  };
}

export function resolveAdminActor(
  ctx: AppContext,
  req: FastifyRequest,
): AdminActor | null {
  const auth = req.headers.authorization?.replace(/^Bearer\s+/i, "").trim();
  if (!auth) {
    return null;
  }
  if (auth === adminSecret()) {
    return bootstrapSuperActor();
  }
  const session = ctx.store.adminSessions?.get(auth);
  if (session && session.expires_at > Date.now()) {
    return session.actor;
  }
  return null;
}

export function requireAdmin(
  ctx: AppContext,
  req: FastifyRequest,
  reply: FastifyReply,
  permission?: AdminPermission,
): AdminActor | null {
  const actor = resolveAdminActor(ctx, req);
  if (!actor) {
    reply.code(401).send({ error: "admin_unauthorized" });
    return null;
  }
  if (permission && !adminRoleHas(actor.role, permission)) {
    reply.code(403).send({ error: "admin_forbidden" });
    return null;
  }
  return actor;
}

export function rememberAdminSession(
  ctx: AppContext,
  token: string,
  actor: AdminActor,
  ttlMs = 12 * 60 * 60 * 1000,
): void {
  if (!ctx.store.adminSessions) {
    ctx.store.adminSessions = new Map();
  }
  ctx.store.adminSessions.set(token, {
    token,
    expires_at: Date.now() + ttlMs,
    actor,
  });
}

export function sanitizeAdminUser(u: AdminUserRecord) {
  const { secret_sha256: _s, ...rest } = u;
  return rest;
}