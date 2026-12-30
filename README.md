# Case File

A daily mystery game. Each day there is one small case with three suspects and a board of nine leads. Follow up to four leads, then make one accusation. Solving it with fewer leads earns a better rating.

- **Motive:** a correct accusation is followed by a choice of three motives. The wrong one lowers the rating.
- **Lies:** players can match a line in a statement to a lead that disproves it, with two wrong guesses allowed.
- **Notebook:** suspects can be marked suspicious or cleared.
- **After the verdict:** how everyone else did, and a breakdown of how many leads the player usually needs.
- **Cold cases:** `/archive` lists cases from earlier days. They don't affect stats or streaks.
- **Challenge a friend:** a finished case can be shared as a link. The friend plays it, then sees both results side by side and can send theirs back.
- **Career:** `/career` shows the player's rank and badges, earned from daily cases only. Ranks and badges are defined in `lib/career.ts`.
- **Installable:** players can add the game to their home screen. It still needs a connection to load a case.
- **Weekly story:** Monday to Saturday cases can leave a loose thread, which players see again on Sunday. Write Sunday's case first, and AI drafts for the rest of that week will add one.

## Run it locally

```bash
npm install
npm run db:push
npm run db:seed      # three sample cases from today (or: npm run db:seed -- 2026-12-18)
npm run dev          # http://localhost:3100
```

Admin is at `/admin` (credentials in `.env`, default `admin` / `changeme123`).

## Raspberry Pi (Docker)

Same setup as ChronoCast: push to GitHub, pull on the Pi, and build the container there. The build bundles `prisma/dev.db`, which is committed so the Pi gets the starting cases. On first start it's copied into a persistent volume, and later rebuilds keep the live database.

First time, on the Pi:

```bash
git clone https://github.com/PingedHobbit/CaseFile.git ~/casefile
cd ~/casefile
cat > .env <<EOF
JWT_SECRET=$(openssl rand -hex 32)
ADMIN_PASSWORD=choose-a-strong-password
CHATLLM_API_KEY=
EOF
docker compose up -d --build
```

Updates:

```bash
cd ~/casefile && git pull && docker compose up -d --build
```

The container refuses to start without `JWT_SECRET` and `ADMIN_PASSWORD`. It listens on port **3002** (ChronoCast uses 3001), so point a Cloudflare Tunnel hostname at `http://localhost:3002`. To change the case-number start date, set `NEXT_PUBLIC_LAUNCH_DATE` under `build: args:` in `docker-compose.yml`.

## How it fits together

- **Stack:** Next.js 14 (App Router), Tailwind, Framer Motion, Prisma + SQLite, jose JWT for admin auth. Same setup as ChronoCast.
- **Cases** are stored as JSON in `Case.data`, matching `CaseSchema` in `lib/case-schema.ts`. `validateCase` enforces the rules: 3 suspects, 8–10 leads, 1–3 key leads, 2 decoy motives and 1–3 lies. Cases saved before motives and lies existed still play without them, but need both before they can be saved as published again.
- **The answer never reaches the browser before you accuse.** `GET /api/case/today` returns lead labels only. `POST /api/case/lead` reveals one lead's result, and `POST /api/case/accuse` returns the verdict and the solution. Like ChronoCast's guess limit, the four-lead limit is enforced in the browser.
- **Progress and stats** are kept in localStorage, keyed by the player's local date.
- **Crowd results** are stored in `Result`, one row per finished play, under a random id that is new for every case. It also holds how many leads were used. Nothing identifies the player. The admin case list shows plays, the share who solved it and average leads for each case.
- **Visit counts** are daily totals in `VisitCount`, shown at `/admin/visits`. The browser remembers where it first came from and what it has already counted that day, and the server only adds one to a total. No visitor id is created. Tag links with `?from=name`, e.g. `?from=instagram`.
- **Challenge links** (`/case/<date>#vs=…`) carry the sender's result and optional name after the `#`, so neither reaches the server. A determined player could forge one.
- **Icons and the link preview image** are in `public/`. Preview addresses use the host of each request, so the tunnel hostname needs no setting.
- **Case numbers** count from `NEXT_PUBLIC_LAUNCH_DATE`.

## Pasting a case

Cases written elsewhere can go into the **Paste a case** box in the admin editor. It takes one case as JSON, either the case itself or `{ "date": "2027-01-10", "data": { … } }`, and fills in the editor for you to check and save. Nothing is saved until you do.

## AI drafting (Abacus.AI ChatLLM)

The admin editor can draft a whole case from a theme, then run a **fairness check**. In the check, the AI plays the case using only the key leads, and the editor warns you if it accuses the wrong suspect or isn't certain.

This uses the Abacus.AI RouteLLM API, which is OpenAI-compatible. Set these in `.env`:

```
CHATLLM_API_KEY="..."                              # your RouteLLM API key
CHATLLM_BASE_URL="https://routellm.abacus.ai/v1"
CHATLLM_MODEL="route-llm"                          # or a specific model id from GET /v1/models
```

All provider code lives in `lib/ai.ts`.
