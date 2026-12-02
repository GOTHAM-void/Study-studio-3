// Gemini text-embedding-004 (768 dimensions) helper for pgvector RAG.
// Returns null cleanly if no Gemini key is configured so callers fall back to lexical search.

export async function generateEmbedding(
  text: string,
  apiKey?: string
): Promise<number[] | null> {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: { parts: [{ text: text.slice(0, 6000) }] },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const values = data?.embedding?.values;
    return Array.isArray(values) && values.length === 768 ? values : null;
  } catch {
    return null;
  }
}
