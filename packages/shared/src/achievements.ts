import type { AchievementId, Pet, PlayerProgress } from "./schema";

export function createPlayerProgress(owner_id: string): PlayerProgress {
  return {
    owner_id,
    unlocked_achievements: [],
    onboarding_flags: {},
    virtual_food_bonus: 0,
    outfit_trial_until: null,
    decoration_fragments: 0,
    share_count: 0,
    feed_streak_days: 0,
    last_feed_ymd: null,
    clean_count: 0,
    medicine_count: 0,
    created_at: new Date().toISOString(),
  };
}

function unlock(progress: PlayerProgress, id: AchievementId): PlayerProgress {
  if (progress.unlocked_achievements.includes(id)) {
    return progress;
  }
  return {
    ...progress,
    unlocked_achievements: [...progress.unlocked_achievements, id],
  };
}

export function recomputeAchievements(
  progress: PlayerProgress,
  pet: Pet | null,
): PlayerProgress {
  let next = progress;
  if (pet) {
    next = unlock(next, "breed_catalog");
    if (pet.name_cognition >= 30) {
      next = unlock(next, "cognition_30");
    }
  }
  if (progress.feed_streak_days >= 7) {
    next = unlock(next, "feed_streak_7");
  }
  if (progress.clean_count >= 10) {
    next = unlock(next, "clean_master");
  }
  if (progress.medicine_count >= 1) {
    next = unlock(next, "first_medicine");
  }
  if (pet?.flags.walk_done_today) {
    next = unlock(next, "walk_week_done");
  }
  if (progress.share_count >= 1) {
    next = unlock(next, "share_once");
  }
  return next;
}

export function recordFeedDay(progress: PlayerProgress, ymd: string): PlayerProgress {
  if (progress.last_feed_ymd === ymd) {
    return progress;
  }
  const yesterday = prevYmd(ymd);
  const streak =
    progress.last_feed_ymd === yesterday
      ? progress.feed_streak_days + 1
      : 1;
  return {
    ...progress,
    last_feed_ymd: ymd,
    feed_streak_days: streak,
  };
}

function prevYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}