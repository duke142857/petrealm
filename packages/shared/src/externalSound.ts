import type { Species } from "./schema";

export type ExternalSoundKind = "external_unfamiliar";

export interface ExternalSoundEvent {
  kind: ExternalSoundKind;
  /** 0–1，固件/麦克风判定 */
  confidence: number;
}

export interface ExternalSoundResponse {
  vocal: string | null;
  animation: string;
  species_note: string;
}

/** PRD 5.9：陌生外界声 — 狗警戒吠，猫仅体态，鱼/其他静音 */
export function resolveExternalSoundVocal(
  species: Species,
  event: ExternalSoundEvent,
): ExternalSoundResponse {
  if (event.confidence < 0.45) {
    return { vocal: null, animation: "none", species_note: "below_threshold" };
  }
  if (species === "dog") {
    return {
      vocal: "vocal_bark_alert",
      animation: "alert_stand_ears",
      species_note: "dog_bark_unfamiliar",
    };
  }
  if (species === "cat") {
    return {
      vocal: null,
      animation: "ears_alert_tail_flick",
      species_note: "cat_silent_alert",
    };
  }
  return { vocal: null, animation: "none", species_note: "species_no_vocal" };
}