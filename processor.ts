// Resilient upload validator and page-aware text chunker for Phase 3 Document Analyzer.

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_PAGE_COUNT = 80;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function validateUploadFile(meta: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  pageCount?: number;
}): { ok: true } | { ok: false; code: string; message: string } {
  if (!ALLOWED_MIME_TYPES.has(meta.mimeType)) {
    return {
      ok: false,
      code: "UNSUPPORTED_FILE_TYPE",
      message: "Supported formats: PDF, DOCX, TXT, Markdown, PNG, JPEG, and WebP.",
    };
  }
  if (meta.sizeBytes <= 0 || meta.sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: "File must be between 1 byte and 25 MB.",
    };
  }
  if (meta.pageCount && meta.pageCount > MAX_PAGE_COUNT) {
    return {
      ok: false,
      code: "PAGE_LIMIT_EXCEEDED",
      message: `Documents are capped at ${MAX_PAGE_COUNT} pages to keep processing fast.`,
    };
  }
  return { ok: true };
}

export interface DocumentChunkInput {
  page_number: number;
  heading: string;
  content: string;
}

// Splits page-indexed text into manageable ~900-char chunks while preserving page numbers and headings.
export function chunkPages(
  pages: Array<{ pageNumber: number; text: string }>,
  maxChars = 900
): DocumentChunkInput[] {
  const chunks: DocumentChunkInput[] = [];

  for (const page of pages) {
    const cleaned = page.text.replace(/\r\n/g, "\n").trim();
    if (!cleaned) continue;

    const firstLine = cleaned.split("\n")[0]?.trim() ?? "";
    const heading = firstLine.length <= 90 ? firstLine.replace(/^#+\s*/, "") : `Page ${page.pageNumber}`;

    if (cleaned.length <= maxChars) {
      chunks.push({ page_number: page.pageNumber, heading, content: cleaned });
      continue;
    }

    const paragraphs = cleaned.split(/\n{2,}/);
    let buffer = "";
    for (const para of paragraphs) {
      if ((buffer + "\n\n" + para).length > maxChars && buffer.trim()) {
        chunks.push({ page_number: page.pageNumber, heading, content: buffer.trim() });
        buffer = para;
      } else {
        buffer = buffer ? `${buffer}\n\n${para}` : para;
      }
    }
    if (buffer.trim()) {
      chunks.push({ page_number: page.pageNumber, heading, content: buffer.trim() });
    }
  }
  return chunks;
}

// Lexical fallback scorer when pgvector embeddings are unavailable (e.g., offline or quota limit)
export function rankChunksLexically<T extends { content: string; heading?: string }>(
  query: string,
  chunks: T[],
  topK = 4
): Array<T & { score: number }> {
  const terms = Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3)
    )
  );
  if (terms.length === 0) return chunks.slice(0, topK).map((c) => ({ ...c, score: 0 }));

  return chunks
    .map((chunk) => {
      const hay = `${chunk.heading ?? ""} ${chunk.content}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (hay.includes(term)) score += 1;
      }
      return { ...chunk, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
