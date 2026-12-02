import { NextResponse } from "next/server";
import { scrubSecrets } from "./crypto";
import { createServiceClient } from "./supabase/server";

export function apiError(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function logSystemError(params: {
  route: string;
  errorCode: string;
  error: unknown;
  userId?: string | null;
}) {
  const rawMessage =
    params.error instanceof Error ? params.error.message : String(params.error);
  const safeMessage = scrubSecrets(rawMessage).slice(0, 500);

  try {
    const admin = createServiceClient();
    await admin.from("system_error_logs").insert({
      route: params.route,
      error_code: params.errorCode,
      message: safeMessage,
      user_id: params.userId ?? null,
    });
  } catch {
    // Fallback to stderr without leaking secrets if DB logging itself fails
    console.error(`[${params.route}] ${params.errorCode}: ${safeMessage}`);
  }
}
