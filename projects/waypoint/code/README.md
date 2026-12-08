<img src="logo.svg" alt="Waypoint logo" width="64" align="right">

# Waypoint

A personal continuous-learning and creation system. Start here:

- **`idea.md`** -- the original product vision
- **`IMPLEMENTATION_PLAN.md`** -- the full architecture, data model, UX and roadmap (read this before touching the code)

## Design

Paper and ink. The interface is monochrome with hairline borders and no gradients; the one accent is ink itself (primary buttons, the selected tab), with a single red "signal" dot reserved for what should catch the eye (the active page, today, what is ready to start). Type is Inter, with JetBrains Mono for small labels and the dot-matrix Doto face for the wordmark and the streak number; all three are bundled (`@fontsource`), so nothing is fetched from the internet. Icons are a small line-icon set drawn in `components/ui/icon.tsx`. Colors, radii and fonts all live in `frontend/src/styles/tokens.css`. Light and dark both meet the WCAG 4.5:1 text contrast standard.

## Layout

This is two independent services, not a monorepo with shared tooling:

```
Waypoint/
├── backend/    Fastify + TypeScript + Prisma + PostgreSQL API server
└── frontend/   Next.js + TypeScript + Tailwind web client
```

They communicate over HTTP; the frontend proxies `/api/backend/*` to the backend (see `frontend/next.config.ts`) so the browser only ever talks to one origin and the session cookie works without CORS complications.

## Running locally

1. **Backend first** -- follow `backend/README.md` (Postgres setup, migrations, then `pnpm dev` on port 4000).
2. **Frontend second** -- follow `frontend/README.md`. For everyday use run `pnpm serve` (builds once, then starts the fast production server on port 3000). `pnpm dev` is for changing the code: it recompiles pages on demand, and the first visit to a topic page can take around half a minute while it compiles the diagram library.
2b. Or run both together in fast mode with `./start.sh` (builds, applies migrations, starts the API on 4000 and the app on 3000; Ctrl+C stops both).
3. Open `http://localhost:3000`. First signup creates the one V1 account (see "owner-only" in `backend/README.md`).

## What it does

Everything in `idea.md` and the V1 plan is built, plus the AI layer. In the app:

| Area | What you can do |
|---|---|
| **Today** | Suggestions ranked by a rule-based engine (project, momentum, review, struggle, goals, resources, what you said matters now). A score inspector shows why each was picked (Settings → Engine details). |
| **What matters now** (`Settings → What matters now`) | Say what you are focusing on, avoiding or curious about, or what is a priority. Items expire on their own and never change your map unless you keep one. |
| **Map** | Topics, areas and prerequisite links (with loop prevention), drawn as a workspace: one lane per area, columns by what you need first, pan and zoom, search, and a red dot on what is ready to start. Select a topic to light up everything it needs and unlocks, and change how far along it is. Start from a domain template, a starter map from the AI, text to extract topics from, or by hand. |
| **Topic workspace** | Open any topic for one place with everything about it: a definition and key facts written for it, a **Study** tab (a lesson written for you, a step-by-step reader, self-test cards, and lessons taught only from material you add: links, pasted text or PDFs), your explanation (Markdown, code, diagrams), its connections, a small map around it, the notes about it (linked or written beside it), a quick way to log practice, and its history. The header shows plain facts (learned 1×, practised 2×, last activity yesterday), never a score. |
| **Goals, Projects, Resources** | Goals tie concepts and projects together. Resources must help something. Creations can carry audio. |
| **Notes** | Markdown with `[[topic]]` links, backlinks, tags, pins, and structured blocks the app draws from data: `flow` diagrams, `table`s, Mermaid, and `chord` blocks for guitar chords. Insert buttons add a ready-to-edit block, and a diagram or table can be copied as Mermaid, Markdown or spreadsheet text. Reflections are notes with a kind. **Side notes** (press `N`, or use the sidebar) open a notebook beside any page: notes you write there are saved as you type, remembered with the page they were written on ("This page" shows just those; "All" shows everything), and are ordinary notes that also appear under Notes. |
| **Inbox** | Capture in one keystroke, triage one item at a time into a concept, note, resource or project. |
| **Reflect, Week, History** | Weekly prompts, a plain-language summary of your week, and every logged session, editable. |
| **Ask** | A companion that answers "what should I learn today?" from your own map, goals and recent work. It can only point at things that exist. Nothing you type is stored. |
| **Tools** | A practice timer that logs the session (everyone), plus a metronome, a fretboard scale viewer and chord diagrams for music. |
| **Spaces** | Several domains side by side, switched from the sidebar. Creating one asks a few optional questions (what you want, your level, why, how you like to learn, how much time you have). The answers shape the AI's starting map, which parts of a topic to start with (chosen without any AI, from your own words), and how long Today's suggestions are. You can change them later in Settings → About your learning. |
| **Files** | PDFs (to extract concepts from) and recordings, with a storage quota, exported with your data. |
| **Settings → API keys** | Add your own AI key (Gemini, Groq, OpenRouter, Anthropic, OpenAI, Mistral, DeepSeek, Together, Ollama, LM Studio or any OpenAI-compatible address) from the app, with no server setup. |
| **Your data** | Full JSON export, notes zip, files zip, account deletion, backups. |

Not built: collaboration or sharing, native mobile apps, audio transcription, importing an export back in, semantic (vector) search. Not verified: the Docker setup and the nightly backup workflow have never been run (no Docker here). The AI prompts have only run against the offline mock and fake servers, never a real model.

## Domain templates

A domain pack (`backend/src/packs/`) is plain data: modules of starter concepts with prerequisites (music has theory, guitar, rhythm, songwriting, synthesis, effects, mixing), suggestions for what to call creations, and hints for AI prompts. Pick one on **Setup** or at **Map → Templates**. Choosing modules produces a proposal that you review, edit, apply and undo exactly like an AI proposal, with no AI or key involved. Items you already have are skipped, and new items still connect to them. The core engine never branches on a pack, and a space with a domain no pack knows works exactly the same. To add a domain, add a file under `packs/` and list it in `packs/index.ts`; `packs.test.ts` checks every pack for duplicate titles, dangling prerequisites and cycles.

## AI

The AI is a replaceable layer, not the database. `backend/src/ai/` holds a provider interface with adapters for any OpenAI-compatible server (OpenAI, OpenRouter, Groq, **Ollama**), Anthropic, Gemini, and an offline **mock** provider that returns canned answers, so everything can be built and tried with no key and no cost. Every AI task declares a versioned prompt and a zod schema; the runner validates the model's answer, asks once more if it is unusable, then falls back to the next provider. Nothing unvalidated is ever stored.

Features that change your map follow one rule: the AI proposes, you review and edit, and only then is anything saved (with undo):

- **Starter map** (Map → Build with AI): describe what you want to learn, get areas, concepts and prerequisites.
- **Extract concepts** (Inbox item or note → Extract concepts): propose concepts from text, connected to concepts you already have.
- **Suggest links** (Map → Suggest links): propose missing `builds_on` / `related_to` links, skipping existing ones and anything that would create a loop.

Extraction reads pasted text, an inbox item, a note, a web page (fetched by the server, with protections against reaching private networks) or an uploaded PDF with selectable text.

In a topic, **Explain / Simplify / Give an example**, **Suggest practice** and **Break this topic down** help you understand and act on it: they send only that topic and a few neighbours, show the result before anything is used, and breaking a topic down is a normal proposal you review and can undo.

Lighter help only affects the text you are looking at, and nothing is kept unless you press Insert: **summarise, make clearer or shorter, expand, quiz me** on a note, and **reflect on this** for a reflection (a short reading of it, one small thing to try, and optional nudges for Today).

**No AI service, or a chatbot you prefer?** Every AI feature has a manual mode, and it opens by itself when no AI service is set up: copy the exact prompt (add your own instructions if you like), paste it into any chatbot, paste the reply back. The reply is checked like a service's would be:

- Replies wrapped in code fences or chatty text are fine, as are trailing commas, curly quotes and comments. If a reply holds an example before the real answer, the block that fits is used.
- If a reply cannot be used, the app lists exactly what is wrong (for example "nodes → item 2 → title is missing") and offers a **correction request** to paste back into the same chatbot so it can fix its own reply. It also tells apart a reply with no JSON, one that was cut off, and one with broken JSON.
- A warning appears when a prompt is long enough that some free chatbots would cut it short. There is no automatic shortening: use less text and copy the prompt again.
- The failed reply is never stored or echoed back; only that a paste failed is counted.

Set it up in the app under **Settings → AI services**: pick a provider (presets for Gemini, Groq, OpenRouter, Anthropic, OpenAI, Mistral, DeepSeek, Together, Ollama, LM Studio, or any OpenAI-compatible address), paste your key, press **Load models** to choose from what your key can use, and **Check settings** to test before saving. Saved providers can be edited, re-keyed, reordered and tested. Failures come back with a code (`invalid_key`, `model_not_found`, `quota_exceeded`, `rate_limited`, `unreachable`, ...) and the app says in plain words what to do about each one. Nothing needs configuring to save an API key: the first time one is saved, the server makes its own encryption key in `backend/data/encryption.key` (readable only by you). Keys are AES-256-GCM encrypted at rest and never sent back to the browser. **Back that file up together with the database**: without it, saved keys cannot be recovered and would have to be entered again. If you prefer, set `ENCRYPTION_KEY` in `backend/.env` yourself (`openssl rand -base64 32`) and it is used instead. Local providers (Ollama, the mock) need no key and work without it. Only usage counts are recorded (`ai_runs`), never prompts or replies.

## Accounts and recovery

There is no email service (everything is free to run), so a forgotten password is handled two ways:

- **Recovery code**: in Settings, create one while signed in. It is shown once, stored only as a hash, and works one time. Use it at *Forgot your password?* to set a new password; that signs out every device.
- **The operator command**, for whoever runs the server, if the code is lost too: `NEW_PASSWORD='...' pnpm user:reset-password you@example.com` (in Docker: `docker compose exec -e NEW_PASSWORD='...' backend node dist/scripts/reset-password.js you@example.com`).

Login, signup and reset are rate limited (5 wrong tries per email per 15 minutes, among others), so a code or password cannot be guessed. Changing your password signs your other devices out.

## Files

Uploads go to `UPLOAD_DIR` on disk behind a small storage interface (swap it for S3-compatible storage later). The type of a file is decided from its first bytes, never its name: only PDF and audio are accepted. Limits are `MAX_UPLOAD_MB` per file and `USER_QUOTA_MB` per person. The frontend's `/api/backend` proxy is configured (`experimental.middlewareClientMaxBodySize` in `frontend/next.config.ts`) to pass bodies up to 100 MB, so raise `MAX_UPLOAD_MB` past that only together with that setting. Files are removed from disk when whatever they were attached to is deleted, and at startup anything orphaned is swept (`pnpm storage:sweep` does it by hand). **Back up `UPLOAD_DIR` together with the database.**

## Tests


```bash
cd backend
pnpm test        # unit tests (engine, scoring, AI tasks, storage, URL safety, ...)
pnpm test:int    # integration tests against a real Postgres, in an isolated `test_isolation` schema

cd ../frontend
pnpm test        # unit tests for the tools (scales, chords, metronome timing, the timer)
```

`test:int` refuses to run unless `DATABASE_URL` points at a `?schema=test_*` schema, so it can never touch real data.

### Browser smoke test

The API tests call the server in-process, so they miss what a real browser sends. `frontend/e2e/smoke.mjs` drives the real app in Chrome (sign up, build a map, Today actions, inbox triage, notes with Mermaid and chord diagrams, goals, resources, search, history editing, reflections, AI assist and manual mode, audio upload and playback, PDF extraction, password change and recovery, a second space, the companion, the tools, mobile overflow, sign out, delete account) and fails on any broken step, console error or unexpected HTTP error. It found a bug that every other test missed: a body-less POST that declared JSON returned 500 for Skip, Archive, Undo and Sign out.

Point it at a backend that uses a throwaway schema, never your real data:

```bash
# terminal 1 -- backend on the isolated schema
cd backend
DATABASE_URL='postgres://USER:PASS@localhost:5432/DB?schema=test_isolation' NODE_ENV=test PORT=4000 \
  CORS_ORIGIN=http://localhost:3200 ENCRYPTION_KEY="$(openssl rand -base64 32)" npx tsx src/server.ts

# terminal 2 -- frontend (build bakes in BACKEND_URL for the /api/backend proxy)
cd frontend && pnpm build && npx next start -p 3200

# terminal 3
cd frontend && E2E_BASE=http://localhost:3200 pnpm e2e    # CHROME_PATH=... if Chrome isn't at /usr/bin/google-chrome
```


## Self-hosting

`docker-compose.yml` runs all three pieces (Postgres, backend, frontend) together. **This has not been run** -- the environment this was written in doesn't have Docker installed, so there was no way to actually build or run the images. Every individual piece it depends on was checked as far as possible without Docker itself:

- `frontend/next.config.ts`'s `output: 'standalone'` was confirmed with a real `pnpm build` to produce the exact file layout the Dockerfile copies.
- Both `package.json` files pin `packageManager` so `corepack enable` installs the right pnpm version inside the image deterministically.
- `prisma` (the CLI, not just `@prisma/client`) was moved into `backend`'s production `dependencies` specifically so it survives `pnpm prune --prod` and is available for `docker-entrypoint.sh` to run migrations on container start.
- Both `docker-compose.yml` and `.github/workflows/backup.yml` were validated as syntactically correct YAML.

None of that proves the images actually build or run. Before relying on this:

```bash
docker compose up --build
# then, once it's up:
curl http://localhost:4000/health
curl http://localhost:3000
```

If something's wrong, it's most likely one of: an Alpine/Prisma binary-target mismatch (the `openssl` package in `backend/Dockerfile` is the known fix for the common case), a build-context issue with `.dockerignore`, or `BACKEND_URL` not resolving between containers (it should be the service name `backend`, already set in `docker-compose.yml`).

## Contributing to this codebase

- Every user-owned database row is scoped by `userId`; new routes must follow the same pattern (see `backend/src/modules/*/service.ts`).
- The frontend's design tokens live in one file (`frontend/src/styles/tokens.css`) -- don't hard-code colors in components.
- No code should be written that isn't covered by `IMPLEMENTATION_PLAN.md` without updating that document first -- it's the source of truth for scope.
