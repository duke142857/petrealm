/** 请求体中的公开境 ID；仍接受已废弃的 micropet_id 键以便迁入旧客户端 */

export function realmIdFromBody(
  body: Record<string, unknown> | null | undefined,
  ...keys: string[]
): string | null {
  const fallback = ["realm_id", "micropet_id", ...keys];
  for (const key of fallback) {
    const raw = body?.[key];
    if (typeof raw === "string") {
      const id = raw.trim().toUpperCase();
      if (id) {
        return id;
      }
    }
  }
  return null;
}