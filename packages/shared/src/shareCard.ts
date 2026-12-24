import type { Pet, ShareCardPayload, WeatherCache } from "./schema";

const MOOD_LINES: Array<{ min: number; line: string }> = [
  { min: 80, line: "今天心情超好" },
  { min: 50, line: "想要多陪一会儿" },
];

function moodLine(mood: number): string {
  for (const row of MOOD_LINES) {
    if (mood >= row.min) {
      return row.line;
    }
  }
  return "想被摸摸头";
}

export function buildShareCard(
  pet: Pet,
  weather: WeatherCache | null,
  milestone: string | null,
): ShareCardPayload {
  return {
    pet_name: pet.name,
    species: pet.species,
    breed: pet.breed,
    real_age: pet.real_age,
    mood: pet.mood,
    mood_line: moodLine(pet.mood),
    weather_icon: weather?.icon ?? null,
    temp_c: weather?.temp_c ?? null,
    milestone,
  };
}

export function detectMilestone(
  pet: Pet,
  prevFeedCount: number,
): string | null {
  if (pet.feed_count === 1 && prevFeedCount === 0) {
    return "first_feed";
  }
  if (pet.age_days === 100) {
    return "home_100_days";
  }
  if (pet.name_cognition >= 50 && pet.name_cognition < 55) {
    return "name_half";
  }
  return null;
}