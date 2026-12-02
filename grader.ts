export type MistakeCategory =
  | "concept_misunderstanding"
  | "wrong_formula"
  | "calculation_error"
  | "sign_error"
  | "unit_error"
  | "incomplete_reasoning"
  | "misread_question";

export type Difficulty = "easy" | "medium" | "hard";

export interface StoredQuestion {
  id: string;
  question_type: "mcq" | "tf" | "fill_blank" | "short_answer" | "numerical" | "match";
  prompt: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  topic_label: string;
  marks: number;
}

export interface ClientSafeQuestion {
  id: string;
  question_type: StoredQuestion["question_type"];
  prompt: string;
  options: string[];
  topic_label: string;
  marks: number;
}

// Strictly removes answer key and explanation before sending questions to the browser
export function stripAnswerKeys(questions: StoredQuestion[]): ClientSafeQuestion[] {
  return questions.map(({ id, question_type, prompt, options, topic_label, marks }) => ({
    id,
    question_type,
    prompt,
    options,
    topic_label,
    marks,
  }));
}

export function classifyMistake(
  questionType: StoredQuestion["question_type"],
  expectedRaw: string,
  givenRaw: string
): MistakeCategory {
  const expected = expectedRaw.trim().toLowerCase();
  const given = givenRaw.trim().toLowerCase();
  if (!given) return "incomplete_reasoning";

  if (questionType === "numerical") {
    const expNum = Number.parseFloat(expected);
    const givNum = Number.parseFloat(given);
    if (!Number.isNaN(expNum) && !Number.isNaN(givNum)) {
      if (Math.abs(expNum + givNum) <= 1e-3 && expNum !== 0) return "sign_error";
      if (Math.abs(expNum * 10 - givNum) <= 1e-2 || Math.abs(expNum / 10 - givNum) <= 1e-2) {
        return "unit_error";
      }
      return "calculation_error";
    }
  }
  return "concept_misunderstanding";
}

export function gradeQuizAttempt(
  questions: StoredQuestion[],
  answers: Record<string, string>
) {
  let score = 0;
  let maxScore = 0;
  const results = questions.map((q) => {
    maxScore += q.marks;
    const given = (answers[q.id] ?? "").trim();
    const expected = q.correct_answer.trim();
    let isCorrect = false;

    if (q.question_type === "numerical") {
      const a = Number.parseFloat(given);
      const b = Number.parseFloat(expected);
      isCorrect = !Number.isNaN(a) && !Number.isNaN(b) && Math.abs(a - b) <= 1e-2;
    } else {
      isCorrect = given.toLowerCase() === expected.toLowerCase();
    }

    const marksAwarded = isCorrect ? q.marks : 0;
    score += marksAwarded;
    const mistakeCategory = isCorrect ? null : classifyMistake(q.question_type, expected, given);

    return {
      question_id: q.id,
      prompt: q.prompt,
      topic_label: q.topic_label,
      user_answer: given,
      correct_answer: expected,
      explanation: q.explanation,
      is_correct: isCorrect,
      marks_awarded: marksAwarded,
      mistake_category: mistakeCategory,
    };
  });

  const accuracyPct = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  return { score, maxScore, accuracyPct, results };
}

export function nextAdaptiveDifficulty(current: Difficulty, accuracyPct: number): Difficulty {
  if (accuracyPct >= 80) return current === "easy" ? "medium" : "hard";
  if (accuracyPct <= 40) return current === "hard" ? "medium" : "easy";
  return current;
}
