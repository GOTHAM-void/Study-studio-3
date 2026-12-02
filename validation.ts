import { z } from "zod";

export const EXPLANATION_STYLES = [
  "beginner",
  "standard",
  "detailed",
  "exam",
  "example",
] as const;

export const AI_PROVIDERS = ["gemini", "groq", "openai", "openrouter"] as const;

export const LEARNING_EVENT_NAMES = [
  "question.asked",
  "quiz.completed",
  "answer.graded",
  "mistake.classified",
  "topic.practiced",
  "flashcard.reviewed",
  "session.completed",
  "revision.completed",
] as const;

export const inviteValidateSchema = z.object({
  code: z.string().trim().min(4).max(40),
});

export const onboardingSchema = z.object({
  full_name: z.string().trim().min(1).max(80),
  country: z.string().trim().min(2).max(60).default("India"),
  educational_board: z.string().trim().min(1).max(80),
  academic_level: z.string().trim().min(1).max(60),
  preferred_language: z.string().trim().min(2).max(40).default("English"),
  explanation_style: z.enum(EXPLANATION_STYLES).default("standard"),
  academic_goals: z.string().trim().max(300).default(""),
  subjects: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
});

export const orchestrateSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  subject_id: z.string().uuid().optional().nullable(),
  message: z.string().trim().min(1).max(4000),
  explanation_style: z.enum(EXPLANATION_STYLES).optional(),
  action_mode: z
    .enum(["default", "simplify", "explain_further", "another_example"])
    .default("default"),
});

export const feedbackSchema = z.object({
  message_id: z.string().uuid(),
  feedback: z.enum(["helpful", "not_helpful"]).optional(),
  is_bookmarked: z.boolean().optional(),
});

export const aiKeySchema = z.object({
  provider: z.enum(AI_PROVIDERS),
  api_key: z.string().trim().min(12).max(256),
});

export const learningEventSchema = z.object({
  event_name: z.enum(LEARNING_EVENT_NAMES),
  subject_id: z.string().uuid().optional().nullable(),
  payload: z.record(z.unknown()).default({}),
});
