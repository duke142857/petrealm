import { applyHungerTick } from "./tick";
import {
  advanceRecovering,
  applyWeatherBody,
  enterSickMild,
  escalateSick,
  tickSevereNeglect,
} from "./sickness";
import { feelFromWeather } from "./weatherFeel";
import type { Pet, World } from "./schema";
import { hygieneAfterMeal } from "./hygiene";

const HUNGER_SICK_HOURS = 6;

export interface SimulateOptions {
  ticks?: number;
  newDay?: boolean;
  afterFeed?: boolean;
}

// 设备 15min tick 或服务端日批共用
export function simulatePet(
  pet: Pet,
  world: World,
  options: SimulateOptions = {},
): Pet {
  if (pet.status === "dead") {
    return pet;
  }

  let next = pet;
  const ticks = options.ticks ?? 1;
  next = applyHungerTick(next, ticks);

  if (next.hunger < 20) {
    next = {
      ...next,
      hunger_low_hours: next.hunger_low_hours + (15 * ticks) / 60,
      flags: { ...next.flags, hunger_alert: true },
    };
  } else {
    next = { ...next, hunger_low_hours: 0 };
  }

  if (next.hunger_low_hours >= HUNGER_SICK_HOURS) {
    next = enterSickMild(next);
  }

  const feel = feelFromWeather(
    world.weather_cache,
    next.outfit_warmth,
  );
  next = applyWeatherBody(next, feel);

  if (next.status === "recovering") {
    if (options.newDay) {
      next = advanceRecovering(next);
    }
  } else if (
    next.status === "sick_mild" ||
    next.status === "sick_moderate"
  ) {
    if (options.newDay) {
      next = escalateSick(next);
    }
  } else if (next.status === "sick_severe") {
    if (options.newDay) {
      next = tickSevereNeglect(next);
    }
  }

  if (options.afterFeed) {
    next = hygieneAfterMeal(next);
  }

  next = {
    ...next,
    cognition_peak: Math.max(next.cognition_peak, next.name_cognition),
  };

  return next;
}