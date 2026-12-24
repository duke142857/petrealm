import type { NotifyMessage } from "@petrealm/shared";
import type { MemoryStore } from "./store";

export function enqueueNotify(
  store: MemoryStore,
  owner_id: string,
  kind: string,
  title: string,
  body: string,
): NotifyMessage {
  const msg: NotifyMessage = {
    notify_id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    owner_id,
    kind,
    title,
    body,
    created_at: new Date().toISOString(),
    read: false,
  };
  store.notifications.set(msg.notify_id, msg);
  return msg;
}

export function listNotifications(
  store: MemoryStore,
  owner_id: string,
  limit = 30,
): NotifyMessage[] {
  return [...store.notifications.values()]
    .filter((n) => n.owner_id === owner_id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, limit);
}