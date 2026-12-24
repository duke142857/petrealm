import type { FeedSchedule } from "./schema";

export function scheduleMatches(
  schedule: FeedSchedule,
  now: Date,
  offsetMin: number,
): boolean {
  if (!schedule.enabled) {
    return false;
  }
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const local = new Date(utcMs + offsetMin * 60_000);
  const weekday = local.getUTCDay();
  if (!schedule.weekdays.includes(weekday)) {
    return false;
  }
  return (
    local.getUTCHours() === schedule.hour &&
    local.getUTCMinutes() === schedule.minute
  );
}

export function createFeedSchedule(input: {
  pet_id: string;
  hour: number;
  minute: number;
  weekdays?: number[];
}): FeedSchedule {
  return {
    schedule_id: `sch_${Math.random().toString(36).slice(2, 10)}`,
    pet_id: input.pet_id,
    hour: input.hour,
    minute: input.minute,
    weekdays: input.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
  };
}