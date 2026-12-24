import {
  createPlayerProgress,
  recomputeAchievements,
  recordFeedDay,
} from "@petrealm/shared";
import type { MemoryStore } from "./store";

export function ensureProgress(store: MemoryStore, owner_id: string) {
  let progress = store.playerProgress.get(owner_id);
  if (!progress) {
    progress = createPlayerProgress(owner_id);
    store.playerProgress.set(owner_id, progress);
  }
  return progress;
}

export function ymdLocal(now: Date, offsetMin: number): string {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const local = new Date(utcMs + offsetMin * 60_000);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, "0");
  const d = String(local.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}