export type CelebrationKind =
  | "none"
  | "birthday"
  | "spring_festival"
  | "lantern"
  | "mid_autumn"
  | "national_day";

export interface CelebrationState {
  kind: CelebrationKind;
  decoration_id: string | null;
  fireworks: boolean;
  push_allowed: boolean;
}

// 公历简表，农历节日先用固定公历占位，后续可换运营配置
const HOLIDAY_MM_DD: Record<string, CelebrationKind> = {
  "01-01": "spring_festival",
  "02-14": "lantern",
  "10-01": "national_day",
  "09-15": "mid_autumn",
};

export function detectCelebration(
  now: Date,
  birthday_mmdd: string | null,
  hostBare: boolean,
): CelebrationState {
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const today = `${mm}-${dd}`;

  if (birthday_mmdd && birthday_mmdd === today) {
    return {
      kind: "birthday",
      decoration_id: "birthday_cake",
      fireworks: !hostBare,
      push_allowed: true,
    };
  }

  const holiday = HOLIDAY_MM_DD[today];
  if (holiday) {
    return {
      kind: holiday,
      decoration_id: `holiday_${holiday}`,
      fireworks: hostBare || holiday === "spring_festival",
      push_allowed: true,
    };
  }

  return {
    kind: "none",
    decoration_id: null,
    fireworks: false,
    push_allowed: false,
  };
}