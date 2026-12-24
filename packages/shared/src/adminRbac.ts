export type AdminRole =
  | "super"
  | "ops"
  | "partner"
  | "support"
  | "readonly";

export type AdminPermission =
  | "platform:write"
  | "partner:write"
  | "inventory:grant"
  | "catalog:read"
  | "audit:read"
  | "users:write"
  | "worlds:read";

export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super: [
    "platform:write",
    "partner:write",
    "inventory:grant",
    "catalog:read",
    "audit:read",
    "users:write",
    "worlds:read",
  ],
  ops: [
    "platform:write",
    "partner:write",
    "inventory:grant",
    "catalog:read",
    "audit:read",
    "worlds:read",
  ],
  partner: ["partner:write", "catalog:read", "audit:read"],
  support: ["inventory:grant", "catalog:read", "audit:read", "worlds:read"],
  readonly: ["catalog:read", "audit:read", "worlds:read"],
};

export interface AdminUserRecord {
  user_id: string;
  display_name: string;
  role: AdminRole;
  /** sha256(password) hex，勿存明文 */
  secret_sha256: string;
  disabled?: boolean;
  created_at: string;
}

export interface AdminAuditEntry {
  id: string;
  at: string;
  actor_id: string;
  actor_role: AdminRole;
  action: string;
  detail: Record<string, unknown>;
}

export function adminRoleHas(
  role: AdminRole,
  permission: AdminPermission,
): boolean {
  return ADMIN_ROLE_PERMISSIONS[role].includes(permission);
}
