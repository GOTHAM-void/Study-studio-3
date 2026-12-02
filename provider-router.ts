export type ProviderName = "gemini" | "groq" | "openai" | "openrouter";

export interface ImageAttachment {
  mimeType: "image/jpeg" | "image/jpg" | "image/png" | "image/webp";
  dataUrl: string;
  sizeBytes: number;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  images?: ImageAttachment[];
}

export interface ProviderCandidate {
  provider: ProviderName;
  model: string;
  fallbackModel?: string;
  apiKey: string;
  keySource: "byok" | "shared";
}

export interface ProviderResponse {
  text: string;
  provider: ProviderName;
  model: string;
  keySource: "byok" | "shared";
  latencyMs: number;
}

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_IMAGES_PER_REQUEST = 3;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const AI_CONFIG: Record<
  ProviderName,
  {
    textModel: string;
    textFallbackModel?: string;
    visionModel?: string;
    supportsVision: boolean;
  }
> = {
  groq: {
    textModel: "openai/gpt-oss-20b",
    textFallbackModel: "openai/gpt-oss-120b",
    visionModel: "qwen/qwen3.8-27b",
    supportsVision: true,
  },
  gemini: {
    textModel: "gemini-2.5-flash",
    textFallbackModel: "gemini-2.5-pro",
    visionModel: "gemini-2.5-flash",
    supportsVision: true,
  },
  openai: {
    textModel: "gpt-4o-mini",
    visionModel: "gpt-4o-mini",
    supportsVision: true,
  },
  openrouter: {
    textModel: "meta-llama/llama-3.3-70b-instruct:free",
    supportsVision: false,
  },
};

export function validateImageAttachments(images: ImageAttachment[]): {
  ok: boolean;
  code?: string;
  message?: string;
} {
  if (images.length > MAX_IMAGES_PER_REQUEST) {
    return {
      ok: false,
      code: "TOO_MANY_IMAGES",
      message: `You can attach at most ${MAX_IMAGES_PER_REQUEST} images per question.`,
    };
  }
  for (const img of images) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(img.mimeType)) {
      return {
        ok: false,
        code: "UNSUPPORTED_IMAGE_FORMAT",
        message: "Unsupported image format. Please upload JPEG, JPG, PNG, or WebP.",
      };
    }
    if (img.sizeBytes <= 0 || img.sizeBytes > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        code: "IMAGE_SIZE_EXCEEDED",
        message: "Each image must be 20 MB or smaller.",
      };
    }
    if (!img.dataUrl.startsWith("data:image/")) {
      return {
        ok: false,
        code: "CORRUPTED_IMAGE",
        message: "The uploaded image appears corrupted. Please try another file.",
      };
    }
  }
  return { ok: true };
}

export function getGeminiEndpoint(model: string, apiKey: string): string {
  const encodedKey = encodeURIComponent(apiKey);
  if (apiKey.trim().startsWith("AQ.")) {
    return `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodedKey}`;
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodedKey}`;
}

export function resolveProviderCandidates(
  byokKeys: Array<{ provider: ProviderName; apiKey: string }>,
  env: Record<string, string | undefined> = process.env,
  options?: { requiresVision?: boolean }
): ProviderCandidate[] {
  const requiresVision = Boolean(options?.requiresVision);
  const pool: Array<{ provider: ProviderName; apiKey: string; keySource: "byok" | "shared" }> = [
    ...byokKeys.map((k) => ({ ...k, keySource: "byok" as const })),
  ];

  if (env.GROQ_API_KEY) pool.push({ provider: "groq", apiKey: env.GROQ_API_KEY, keySource: "shared" });
  if (env.GEMINI_API_KEY) pool.push({ provider: "gemini", apiKey: env.GEMINI_API_KEY, keySource: "shared" });
  if (env.OPENAI_API_KEY) pool.push({ provider: "openai", apiKey: env.OPENAI_API_KEY, keySource: "shared" });

  return pool
    .filter((entry) => !requiresVision || AI_CONFIG[entry.provider].supportsVision)
    .map((entry) => {
      const cfg = AI_CONFIG[entry.provider];
      return {
        provider: entry.provider,
        model: requiresVision && cfg.visionModel ? cfg.visionModel : cfg.textModel,
        fallbackModel: requiresVision ? undefined : cfg.textFallbackModel,
        apiKey: entry.apiKey,
        keySource: entry.keySource,
      };
    });
}

async function callGemini(
  model: string,
  apiKey: string,
  systemPrompt: string,
  messages: ChatTurn[]
): Promise<string> {
  const url = getGeminiEndpoint(model, apiKey);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((m) => {
        const parts: Array<Record<string, unknown>> = [{ text: m.content }];
        for (const img of m.images ?? []) {
          const base64 = img.dataUrl.split(",")[1] ?? "";
          parts.push({ inline_data: { mime_type: img.mimeType, data: base64 } });
        }
        return { role: m.role === "assistant" ? "model" : "user", parts };
      }),
    }),
  });
  if (!res.ok) throw new Error(`gemini_http_${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("gemini_empty_response");
  return text;
}

async function callOpenAICompatible(
  endpoint: string,
  provider: ProviderName,
  model: string,
  apiKey: string,
  systemPrompt: string,
  messages: ChatTurn[]
): Promise<string> {
  const formattedMessages = [
    { role: "system", content: systemPrompt },
    ...messages.map((m) => {
      if (!m.images || m.images.length === 0) {
        return { role: m.role, content: m.content };
      }
      return {
        role: m.role,
        content: [
          { type: "text", text: m.content || "Please examine the attached image(s) and solve step by step." },
          ...m.images.map((img) => ({
            type: "image_url",
            image_url: { url: img.dataUrl },
          })),
        ],
      };
    }),
  ];

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages: formattedMessages }),
  });
  if (!res.ok) throw new Error(`${provider}_http_${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${provider}_empty_response`);
  return text;
}

export async function invokeWithFallback(
  candidates: ProviderCandidate[],
  systemPrompt: string,
  messages: ChatTurn[]
): Promise<ProviderResponse> {
  if (candidates.length === 0) throw new Error("NO_AI_PROVIDER_CONFIGURED");
  let lastError: unknown = null;

  for (const candidate of candidates) {
    const models = candidate.fallbackModel
      ? [candidate.model, candidate.fallbackModel]
      : [candidate.model];

    for (const model of models) {
      const started = Date.now();
      try {
        let text = "";
        if (candidate.provider === "gemini") {
          text = await callGemini(model, candidate.apiKey, systemPrompt, messages);
        } else if (candidate.provider === "groq") {
          text = await callOpenAICompatible(
            "https://api.groq.com/openai/v1/chat/completions",
            candidate.provider,
            model,
            candidate.apiKey,
            systemPrompt,
            messages
          );
        } else if (candidate.provider === "openrouter") {
          text = await callOpenAICompatible(
            "https://openrouter.ai/api/v1/chat/completions",
            candidate.provider,
            model,
            candidate.apiKey,
            systemPrompt,
            messages
          );
        } else {
          text = await callOpenAICompatible(
            "https://api.openai.com/openai/v1/chat/completions",
            candidate.provider,
            model,
            candidate.apiKey,
            systemPrompt,
            messages
          );
        }
        return {
          text,
          provider: candidate.provider,
          model,
          keySource: candidate.keySource,
          latencyMs: Date.now() - started,
        };
      } catch (err) {
        lastError = err;
      }
    }
  }
  throw lastError ?? new Error("ALL_AI_PROVIDERS_FAILED");
}
