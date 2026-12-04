import { Frown, Annoyed, Meh, Smile, Laugh } from "lucide-react";

/** One icon per point on the 1–5 mood scale, shared by every mood view. */
export const MOOD_ICONS = { 1: Frown, 2: Annoyed, 3: Meh, 4: Smile, 5: Laugh };

export const getMoodIcon = (value) =>
  MOOD_ICONS[Math.min(5, Math.max(1, Math.round(Number(value) || 3)))];
