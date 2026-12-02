import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { apiError } from "@/lib/errors";

export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("UNAUTHORIZED", "Sign in required.", 401);

  const url = new URL(req.url);
  const conversationId = url.searchParams.get("id");

  if (conversationId) {
    const { data: messages, error } = await supabase
      .from("messages")
      .select("id, role, content, metadata, is_bookmarked, feedback, created_at")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) return apiError("FETCH_FAILED", "Could not load conversation.", 500);
    return NextResponse.json({ messages: messages ?? [] });
  }

  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, title, subject_id, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(30);

  if (error) return apiError("FETCH_FAILED", "Could not load conversations.", 500);
  return NextResponse.json({ conversations: conversations ?? [] });
}

export async function DELETE(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("UNAUTHORIZED", "Sign in required.", 401);

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return apiError("INVALID_INPUT", "Conversation ID required.", 400);

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return apiError("DELETE_FAILED", "Could not delete conversation.", 500);
  return NextResponse.json({ ok: true });
}
