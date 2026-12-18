# Case File

A daily mystery game. Each day there is one small case with three suspects and a board of nine leads. Follow up to four leads, then make one accusation. Solving it with fewer leads earns a better rating.

## Run it locally

```bash
npm install
npm run db:push
npm run db:seed      # three sample cases: today, tomorrow and the day after
npm run dev          # http://localhost:3100
```

Admin is at `/admin` (credentials in `.env`, default `admin` / `changeme123`).

## How it fits together

- **Stack:** Next.js 14 (App Router), Tailwind, Framer Motion, Prisma + SQLite, jose JWT for admin auth. Same setup as ChronoCast.
- **Cases** are stored as JSON in `Case.data`, matching `CaseSchema` in `lib/case-schema.ts`. `validateCase` enforces the rules: 3 suspects, 8–10 leads, and 1–3 key leads.
- **The answer never reaches the browser before you accuse.** `GET /api/case/today` returns lead labels only. `POST /api/case/lead` reveals one lead's result, and `POST /api/case/accuse` returns the verdict and the solution. Like ChronoCast's guess limit, the four-lead limit is enforced in the browser.
- **Progress and stats** are kept in localStorage, keyed by the player's local date.
- **Case numbers** count from `NEXT_PUBLIC_LAUNCH_DATE`.

## AI drafting (Abacus.AI ChatLLM)

The admin editor can draft a whole case from a theme, then run a **fairness check**. In the check, the AI plays the case using only the key leads, and the editor warns you if it accuses the wrong suspect or isn't certain.

This uses the Abacus.AI RouteLLM API, which is OpenAI-compatible. Set these in `.env`:

```
CHATLLM_API_KEY="..."                              # your RouteLLM API key
CHATLLM_BASE_URL="https://routellm.abacus.ai/v1"
CHATLLM_MODEL="route-llm"                          # or a specific model id from GET /v1/models
```

All provider code lives in `lib/ai.ts`.
