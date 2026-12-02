// Concept Mastery Engine & Prerequisite Detector (Phase 5 P1).
// Combines accuracy, question difficulty, consistency streak, and recency decay.

export interface MasterySignals {
  attempts: number;
  correct: number;
  difficultyWeight: number; // 0.8 (easy), 1.0 (medium), 1.2 (hard)
  consistencyStreak: number;
  daysSincePractice: number;
}

export function computeConceptMastery(signals: MasterySignals): {
  score: number;
  status: "unattempted" | "weak" | "needs_revision" | "strong";
} {
  if (signals.attempts <= 0) return { score: 0, status: "unattempted" };

  const baseAccuracy = (signals.correct / signals.attempts) * 100;
  // Distinguishes one lucky correct answer from consistent repeated mastery
  const confidenceFactor = Math.min(1, 0.55 + signals.attempts * 0.15);
  const streakBonus = Math.min(10, signals.consistencyStreak * 2.5);
  // Gentle recency decay after 7 days without practice
  const decayPenalty = signals.daysSincePractice > 7 ? Math.min(25, (signals.daysSincePractice - 7) * 1.5) : 0;

  const raw = baseAccuracy * confidenceFactor * signals.difficultyWeight + streakBonus - decayPenalty;
  const score = Math.round(Math.max(0, Math.min(100, raw)) * 100) / 100;

  let status: "weak" | "needs_revision" | "strong" = "needs_revision";
  if (score < 50) status = "weak";
  else if (score >= 78 && signals.daysSincePractice <= 14) status = "strong";

  return { score, status };
}

export interface PrereqEdge {
  prerequisite: string;
  dependent: string;
}

export function findWeakPrerequisites(
  targetTopic: string,
  edges: PrereqEdge[],
  masteryMap: Record<string, number>,
  threshold = 60
): Array<{ topic: string; mastery: number }> {
  const prereqs = edges
    .filter((e) => e.dependent.toLowerCase() === targetTopic.toLowerCase())
    .map((e) => e.prerequisite);

  return prereqs
    .map((topic) => ({ topic, mastery: masteryMap[topic] ?? 0 }))
    .filter((item) => item.mastery < threshold)
    .sort((a, b) => a.mastery - b.mastery);
}
