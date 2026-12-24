export type FeedRejectAnimation = "bowl_push_away";

export interface FeedFeedbackState {
  code: string;
  animation: FeedRejectAnimation;
  until: string;
  message_zh: string;
}

const TTL_MS = 45_000;

export function writeFeedRejectFeedback(
  ambient_config: Record<string, unknown>,
  code: string,
  message_zh: string,
  now: Date = new Date(),
): Record<string, unknown> {
  const until = new Date(now.getTime() + TTL_MS).toISOString();
  return {
    ...ambient_config,
    feed_feedback: {
      code,
      animation: "bowl_push_away",
      until,
      message_zh,
    } satisfies FeedFeedbackState,
  };
}

export function readFeedFeedback(
  ambient_config: Record<string, unknown>,
  now: Date = new Date(),
): FeedFeedbackState | null {
  const raw = ambient_config.feed_feedback as FeedFeedbackState | undefined;
  if (!raw?.until) {
    return null;
  }
  if (new Date(raw.until).getTime() < now.getTime()) {
    return null;
  }
  return raw;
}

export function clearFeedFeedback(
  ambient_config: Record<string, unknown>,
): Record<string, unknown> {
  if (!ambient_config.feed_feedback) {
    return ambient_config;
  }
  const next = { ...ambient_config };
  delete next.feed_feedback;
  return next;
}