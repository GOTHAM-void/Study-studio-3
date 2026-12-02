# AI Study Tutor

Private, zero-cost full-stack multimodal AI learning workspace for a small study group (5–30 friends).

## Stack
- **Frontend & API:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database & Auth:** Supabase (Auth + PostgreSQL + `pgvector` + Row-Level Security)
- **AI Routing:** Groq (`openai/gpt-oss-20b` text + `qwen/qwen3.8-27b` vision) & Gemini (`gemini-2.5-flash`) with optional encrypted BYOK keys
- **PWA:** Standalone Web App Manifest + Service Worker

## Setup (3 Steps)

1. **Database:** Open your Supabase **SQL Editor** and run `supabase/schema.sql` once.
   - Initial friend invite code: `STUDY-FRIENDS-01` (change or disable after your friends join).
2. **Environment:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase URL/keys, a 64-char hex `ENCRYPTION_SECRET`, and `GROQ_API_KEY` / `GEMINI_API_KEY`.
3. **Run & Deploy:**
   ```bash
   npm install
   npm test
   npm run dev
   ```
   Push to GitHub and import into Vercel with the same environment variables.
