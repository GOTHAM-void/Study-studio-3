import type { SupabaseClient } from "@supabase/supabase-js";
import { learningEventSchema } from "../validation";

export async function emitLearningEvent(
  supabase: SupabaseClient,
  userId: string,
  input: {
    event_name: string;
    subject_id?: string | null;
    payload?: Record<string, unknown>;
  }
) {
  const parsed = learningEventSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid learning event: ${parsed.error.issues[0]?.message}`);
  }

  const { error } = await supabase.from("learning_events").insert({
    user_id: userId,
    event_name: parsed.data.event_name,
    subject_id: parsed.data.subject_id ?? null,
    payload: parsed.data.payload,
  });

  if (error) {
    throw new Error(`Learning event insert failed: ${error.message}`);
  }
}
