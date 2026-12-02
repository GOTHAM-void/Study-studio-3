// Lightweight FSRS-inspired spaced repetition scheduler (zero external deps).
// Rating: 1 = Again, 2 = Hard, 3 = Good, 4 = Easy.

export type FsrsRating = 1 | 2 | 3 | 4;

export interface FsrsCardState {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: "new" | "learning" | "review" | "relearning";
}

export interface FsrsReviewResult extends FsrsCardState {
  intervalDays: number;
  dueAt: string;
}

export function reviewFlashcard(
  card: FsrsCardState,
  rating: FsrsRating,
  now = new Date()
): FsrsReviewResult {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  let stability = Math.max(0.5, Number(card.stability) || 1);
  let difficulty = clamp(Number(card.difficulty) || 5, 1, 10);
  let reps = Number(card.reps) || 0;
  let lapses = Number(card.lapses) || 0;
  let nextState: FsrsCardState["state"] = card.state;
  let intervalDays = 1;

  if (rating === 1) {
    lapses += 1;
    stability = Math.max(0.5, stability * 0.4);
    difficulty = clamp(difficulty + 0.8, 1, 10);
    nextState = reps > 0 ? "relearning" : "learning";
    intervalDays = 0.04; // ~1 hour re-review
  } else {
    reps += 1;
    const growth = rating === 2 ? 1.2 : rating === 3 ? 2.1 : 2.9;
    const diffFactor = 1.35 - difficulty * 0.05;
    stability = Math.round(Math.max(1, stability * growth * diffFactor) * 100) / 100;
    difficulty = clamp(difficulty + (rating === 2 ? 0.3 : rating === 4 ? -0.4 : -0.1), 1, 10);
    nextState = "review";
    intervalDays = Math.max(1, Math.round(stability));
  }

  const dueAt = new Date(now.getTime() + intervalDays * 86400 * 1000).toISOString();
  return { stability, difficulty, reps, lapses, state: nextState, intervalDays, dueAt };
}
