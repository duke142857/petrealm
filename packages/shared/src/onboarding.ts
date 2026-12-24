import type { PlayerProgress } from "./schema";

export type OnboardingDay = "D1" | "D3" | "D5" | "D7";

export interface OnboardingTask {
  day: OnboardingDay;
  title: string;
  reward_label: string;
  flag_key: string;
}

export const ONBOARDING_TASKS: OnboardingTask[] = [
  {
    day: "D1",
    title: "首次喂食并撸一下",
    reward_label: "虚拟粮 +5",
    flag_key: "onboard_d1",
  },
  {
    day: "D3",
    title: "根据天气换衣一次",
    reward_label: "围巾体验 24h",
    flag_key: "onboard_d3",
  },
  {
    day: "D5",
    title: "完成一次清理或晒一下",
    reward_label: "装扮券碎片",
    flag_key: "onboard_d5",
  },
  {
    day: "D7",
    title: "认知达 30% 或开启定时喂",
    reward_label: "小额粮包",
    flag_key: "onboard_d7",
  },
];

export function onboardingDayIndex(createdAt: string, now: Date): number {
  const start = new Date(createdAt);
  const diff = now.getTime() - start.getTime();
  return Math.min(7, Math.max(1, Math.floor(diff / 86_400_000) + 1));
}

export function claimOnboarding(
  progress: PlayerProgress,
  task: OnboardingTask,
): PlayerProgress {
  if (progress.onboarding_flags[task.flag_key]) {
    return progress;
  }
  let next: PlayerProgress = {
    ...progress,
    onboarding_flags: {
      ...progress.onboarding_flags,
      [task.flag_key]: true,
    },
  };
  if (task.day === "D1") {
    next = { ...next, virtual_food_bonus: next.virtual_food_bonus + 5 };
  }
  if (task.day === "D3") {
    const until = new Date(Date.now() + 24 * 3600_000).toISOString();
    next = { ...next, outfit_trial_until: until };
  }
  if (task.day === "D5") {
    next = { ...next, decoration_fragments: next.decoration_fragments + 1 };
  }
  if (task.day === "D7") {
    next = { ...next, virtual_food_bonus: next.virtual_food_bonus + 3 };
  }
  return next;
}

export function canClaimTask(
  progress: PlayerProgress,
  task: OnboardingTask,
  dayIndex: number,
  petCognition: number,
  hasSchedule: boolean,
): boolean {
  if (progress.onboarding_flags[task.flag_key]) {
    return false;
  }
  const required = Number(task.day.slice(1));
  if (dayIndex < required) {
    return false;
  }
  if (task.day === "D7") {
    return petCognition >= 30 || hasSchedule;
  }
  if (task.day === "D1") {
    return (
      Boolean(progress.onboarding_flags.onboard_d1_feed) &&
      Boolean(progress.onboarding_flags.onboard_d1_stroke)
    );
  }
  if (task.day === "D3") {
    return Boolean(progress.onboarding_flags.onboard_d3_outfit);
  }
  if (task.day === "D5") {
    return (
      Boolean(progress.onboarding_flags.onboard_d5_clean) ||
      Boolean(progress.onboarding_flags.onboard_d5_action)
    );
  }
  return true;
}