# Evidence, Please

**Visa Evidence Consistency Review — powered by Gemma 4**

[![Watch the video](https://github.com/user-attachments/assets/26232969-9573-43ce-b142-5f88307ae4bd)](https://youtu.be/OqTP5agZW5I)

Evidence, Please is an AI-assisted document review system for visa and immigration
cases. It ingests the pile of documents an applicant submits (passports, payslips,
employment letters, degree certificates, bank statements, utility bills, etc.),
extracts structured facts with Gemma 4, normalizes entities across documents, and
surfaces cross-document contradictions, timeline gaps, and missing evidence — so a
human officer spends minutes, not hours, per file.

Built for the **Gemma 4 Good Hackathon** (Kaggle). Targets the **Main Track**,
**Safety & Trust Prize**, and **Ollama Prize**.

> **Important:** Every finding in this system is AI-assisted and for human review
> only. Nothing in Evidence, Please is a legal determination, an immigration
> decision, or a fraud determination. Sample workflows shipped with the demo are
> illustrative, not official government requirements.

---

## What it does

1. **Upload** — Officer creates a case, attaches a workflow template (AU Skilled
   Worker, US H-1B, etc.), and drops the applicant's documents into the case.
2. **Ingest** — PDFs are rasterized page-by-page; images pass straight through.
3. **Extract** — Each page goes through Gemma 4 with an extraction prompt that
   classifies the document type and pulls out structured fields (names, dates,
   amounts, addresses, employer names, …) with per-field confidence scores.
4. **Normalize** — A second Gemma 4 pass merges variant spellings, canonicalises
   entities (people, addresses, employers, education history, income), and keeps
   a provenance trail back to the source document.
5. **Analyze** — A third Gemma 4 pass cross-references applicant claims with
   normalized facts against the workflow template's requirements, and emits
   findings (contradictions, gaps, missing evidence, unsupported claims) plus
   follow-up suggestions.
6. **Review** — The officer sees findings as ink-stamp badges on a dark review
   console. Each finding carries its reasoning, confidence, and source
   references. The officer can mark findings as Reviewed or Dismissed, add
   notes, and export the full report as JSON.

Every step is logged to an immutable audit trail.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│  Next.js 16 (App Router) — dark review console, server actions   │
├──────────────────────────────────────────────────────────────────┤
│  REST API                                                         │
│  /api/cases              /api/documents/[id]                      │
│  /api/cases/[id]         /api/findings/[id]                       │
│  /api/cases/[id]/analyze /api/workflows                           │
│  /api/cases/[id]/export  /api/audit                               │
├──────────────────────────────────────────────────────────────────┤
│  BullMQ queue (Redis) — async analysis jobs                       │
├──────────────────────────────────────────────────────────────────┤
│  Analysis Worker                                                  │
│    1. Ingest (pdfjs-dist + canvas, or sharp for images)           │
│    2. Extract + classify (Gemma 4 per page)                       │
│    3. Normalize entities  (Gemma 4 across case)                   │
│    4. Consistency analyze (Gemma 4 against workflow template)     │
├──────────────────────────────────────────────────────────────────┤
│  Model Adapter                                                    │
│    ├── OllamaAdapter  → http://ollama:11434 /api/chat             │
│    └── MockAdapter    → precomputed fixtures (demo mode)          │
├──────────────────────────────────────────────────────────────────┤
│  Prisma 6 → PostgreSQL 16                                         │
│  12 models, full foreign keys, enum types                         │
└──────────────────────────────────────────────────────────────────┘
```

### Tech stack

| Layer          | Choice                              | Why                                                                  |
| -------------- | ----------------------------------- | -------------------------------------------------------------------- |
| Framework      | Next.js 16 + React 19               | App Router, server actions, standalone output for Docker             |
| Language       | TypeScript (strict)                 | Prisma types + Zod runtime schemas                                   |
| Database       | PostgreSQL 16                       | JSONB for flexible extracted facts, full FKs, ACID for audit trail   |
| ORM            | Prisma 6                            | Schema-first, type-safe queries, migrations                          |
| Queue          | BullMQ + ioredis                    | Decouples long-running analysis from HTTP cycle                      |
| PDF ingestion  | pdfjs-dist 5 (legacy) + canvas      | Page-by-page raster without shelling out                             |
| Image handling | sharp                               | Fast resize + normalization before OCR                               |
| LLM            | Gemma 4 via Ollama `/api/chat`      | Local, private, no data leaves the host                              |
| UI             | Tailwind v4 + shadcn/ui + Base UI   | Dark review aesthetic with ink-stamp findings                        |
| Validation     | Zod v4                              | Shared types between API boundary and form handling                  |
| Deployment     | Docker Compose (4 services)         | One-command bring-up: `app`, `postgres`, `redis`, `ollama`           |

---

## Prerequisites

- **Docker & Docker Compose** (v2)
- **Node 20+** and **npm 10+** (only required for local dev outside Docker)
- **Ollama** — either installed on the host, or use the bundled `ollama` service
- (Mac/Apple Silicon users) Docker Desktop with Rosetta or Apple Silicon images
- ~8 GB free RAM if running Gemma 4 locally via Ollama

---

## Quick start — Docker Compose

```bash
# 1. Clone and enter the project
git clone <repo-url> evidence-please
cd evidence-please

# 2. Copy the env file
cp .env.example .env
# (the defaults work for the Docker setup)

# 3. Bring up all services
docker compose up -d

# 4. Apply database migrations
docker compose exec app npm run db:migrate

# 5. Seed demo data (2 workflow templates, 2 cases)
docker compose exec app npm run db:seed

# 6. Pull the Gemma 4 model into the ollama container
docker compose exec ollama ollama pull gemma4:4b
# (the demo works without this step if MODEL_PROVIDER=mock in .env)

# 7. Open the app
open http://localhost:3000
```

Once at http://localhost:3000 you should see the dark "Evidence, Please" console
with the seeded cases in the table.

---

## Quick start — Local dev (without Docker)

```bash
# 1. Install deps
npm install

# 2. Bring up just the datastores
docker compose up -d postgres redis

# 3. Migrate + seed
npm run db:migrate
npm run db:seed

# 4. (Optional) start Ollama on the host
ollama serve &
ollama pull gemma4:4b

# 5. Run the app
npm run dev
```

The Next.js dev server starts on http://localhost:3000. The analysis worker
boots lazily on the first `/api/cases/[id]/analyze` request.

---

## Environment variables

| Variable          | Default                                                       | Description                                          |
| ----------------- | ------------------------------------------------------------- | ---------------------------------------------------- |
| `DATABASE_URL`    | `postgresql://postgres:postgres@localhost:5433/evidence`      | Prisma connection string                             |
| `REDIS_URL`       | `redis://localhost:6379`                                      | BullMQ connection                                    |
| `MODEL_PROVIDER`  | `mock`                                                        | `mock` or `ollama`                                   |
| `OLLAMA_BASE_URL` | `http://localhost:11434`                                      | Only used when `MODEL_PROVIDER=ollama`               |
| `OLLAMA_MODEL`    | `gemma4:4b`                                                   | Ollama model tag                                     |
| `UPLOAD_DIR`      | `./uploads`                                                   | Where uploaded documents and rasterized pages go     |
| `NODE_ENV`        | `development`                                                 | Standard                                             |

Note: inside Docker Compose the database is reachable as `postgres:5432`; host
port is `5433` to avoid collisions with a local Postgres install.

---

## The 4-stage Gemma 4 pipeline

Each stage is a separate service with a prompt template in `prompts/`.

### Stage 1 — Ingestion (`src/services/document-ingestion.ts`)

- PDFs: `pdfjs-dist` legacy build rasterizes each page through `canvas` at
  1.5× device scale. Page images land in `uploads/{caseId}/{docId}/pages/`.
- Images: normalized via `sharp`, saved alongside the page metadata.
- Per-page dimensions, MIME type, and page count are written to `DocumentPage`.

### Stage 2 — Extraction + classification (`src/services/extraction.ts`)

- Prompt: `prompts/classify-and-extract.txt`
- Input: one page image
- Output (JSON): `doc_type`, `classification_confidence`, an array of `fields`
  with `{ name, value, confidence }`, and the raw OCR text.
- Facts are stored in `ExtractedFact` with `entityType` mapped from the field
  name (e.g. `full_name` → `person`, `employer_name` → `employer`).
- Document classification is the maximum-confidence `doc_type` across pages.

### Stage 3 — Entity normalization (`src/services/normalization.ts`)

- Prompt: `prompts/normalize-entities.txt`
- Input: the full set of extracted facts for a case
- Output (JSON): an array of canonical entities with `{ type, canonical,
  variants, date_from, date_to, sources }` where each source tracks
  `doc_id` + confidence.
- Normalized entities replace the case's previous `Entity` rows on every run.

### Stage 4 — Consistency analysis (`src/services/consistency-analysis.ts`)

- Prompt: `prompts/analyze-consistency.txt`
- Input: applicant claims, workflow requirements, normalized entities, all
  facts, and the workflow template.
- Output (JSON): an array of `findings` (severity, type, title, description,
  reasoning, sources, confidence), an array of `follow_ups`, and a
  `completeness_score` between 0 and 1.
- Findings and follow-ups replace the case's previous rows; the case's
  `status` flips to `reviewed` and its `completenessScore` + `flagCount`
  are updated.

Every stage logs to `AuditEvent` with the stage name and token count.

---

## Switching between Mock and Ollama

The `ModelAdapter` interface lives in `src/services/model-adapter.ts`. There are
two implementations:

- **MockAdapter** (`src/services/mock-adapter.ts`) — returns precomputed
  fixtures: a passport extraction, 6 normalized entities, 5 findings, and 4
  follow-ups. Zero network calls. Perfect for demos on a laptop without a GPU
  or for deterministic testing.
- **OllamaAdapter** (`src/services/ollama-adapter.ts`) — calls the Ollama REST
  API `/api/chat` endpoint with `format: "json"` for strict JSON output.
  Automatically retries with a stricter prompt if the model drifts.

Switch via `MODEL_PROVIDER` in `.env`:

```bash
# Demo / development (default)
MODEL_PROVIDER=mock

# Real Gemma 4 inference
MODEL_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4:4b
```

The adapter is constructed lazily via dynamic import so the heavy `ollama`
dependency is never loaded in mock mode.

---

## Pulling and running Gemma 4 via Ollama

On the host:

```bash
# Install Ollama (if not already installed)
brew install ollama        # macOS
# or
curl -fsSL https://ollama.com/install.sh | sh   # Linux

# Start the Ollama server
ollama serve

# Pull Gemma 4 E4B (~3 GB)
ollama pull gemma4:4b

# Test it
ollama run gemma4:4b "Return ONLY valid JSON: {\"ok\": true}"
```

Inside the Docker Compose stack:

```bash
docker compose exec ollama ollama pull gemma4:4b
docker compose exec ollama ollama list    # confirm the model is available
```

The first analysis request warms the model, which can take 15–30 seconds on a
cold start. Subsequent calls reuse the loaded weights.

---

## Demo walkthrough (seeded data)

After `npm run db:seed`, two cases are available at http://localhost:3000/cases:

### Case A — Priya Ananya Sharma (AU Skilled Worker)

- Status: **reviewed**, completeness **68%**, **3** flags
- 6 documents: passport, driver licence, 2 payslips, degree certificate,
  employment letter
- 5 findings:
  - **Critical** — address mismatch between licence and employment letter
  - **Warning** — 4-month employment gap in 2024
  - **Warning** — payslips only cover 2 of the 6 required months
  - **Warning** — no English language test result on file
  - **Info** — applicant's name appears in three spelling variants

### Case B — James Wei Chen (US H-1B)

- Status: **reviewed**, completeness **54%**, **4** flags
- 5 documents: passport, resume, degree, employment letter, pay stubs
- 5 findings:
  - **Critical** — resume claims 10 years of engineering experience but
    employment letters only account for 6 years
  - **Critical** — degree is in Marketing but the H-1B is for a Software
    Engineer role
  - **Warning** — no LCA / prevailing wage determination on file
  - **Info** — passport is valid through 2028
  - **Info** — pay rate consistent across all stubs

Click into either case to see the full 5-tab review: Overview, Documents,
Timeline, Findings, Follow-ups. Click any finding to open the drawer with the
full reasoning and the officer review controls.

---

## Project layout

```
evidence-please/
├── docker-compose.yml          # 4 services: app, postgres, redis, ollama
├── Dockerfile                  # Multi-stage, includes native deps for canvas
├── prisma/
│   ├── schema.prisma           # 12 models, 11 enums
│   ├── migrations/             # Initial migration
│   └── seed.ts                 # Demo data
├── prompts/
│   ├── classify-and-extract.txt
│   ├── normalize-entities.txt
│   ├── analyze-consistency.txt
│   └── document-classify.txt
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # REST endpoints
│   │   ├── cases/              # Dashboard + review pages
│   │   ├── workflows/          # Template pages
│   │   └── audit/              # Audit log page
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitives
│   │   ├── stamps/             # Ink-stamp badge component
│   │   ├── layout/             # Sidebar, app shell
│   │   ├── cases/              # Case tabs and views
│   │   ├── documents/          # Upload dropzone, grid, viewer
│   │   ├── findings/           # Finding card, detail drawer
│   │   └── timeline/           # Evidence timeline
│   ├── lib/                    # db, queue, storage, audit, worker-init
│   ├── services/               # model adapters, extraction, normalization, analysis, ingestion
│   ├── types/                  # Zod schemas shared across client/server
│   └── worker/                 # BullMQ analysis worker
└── uploads/                    # Uploaded documents + rasterized pages (runtime)
```

---

## Common commands

```bash
npm run dev              # Start Next.js dev server
npm run build            # Production build
npm run start            # Run production build

npm run db:migrate       # Apply migrations to the configured database
npm run db:seed          # Seed demo data
npm run db:reset         # Reset + re-migrate + re-seed (destructive)
npm run db:studio        # Open Prisma Studio

npm run docker:up        # docker compose up -d
npm run docker:down      # docker compose down
npm run docker:logs      # Tail the app container logs
npm run ollama:pull      # Pull gemma4:4b into the ollama container
```

---

## Safety, trust, and human review

Evidence, Please is explicitly designed as an **assistive** tool for officers,
not an autonomous decision system. Four things are baked in:

1. **Explainability by default.** Every finding stores its own `reasoning` and
   `sourceFacts` array. The UI surfaces both in the finding drawer so the
   officer can verify the chain of evidence before accepting anything.
2. **Confidence scores everywhere.** Field-level confidence from extraction,
   classification confidence per document, and finding-level confidence from
   analysis — all visible in the UI.
3. **Immutable audit trail.** Every action — upload, extraction, finding
   generation, officer review, export — is appended to `AuditEvent` with a
   timestamp and JSON payload. No delete path.
4. **Human-in-the-loop review states.** Findings start as `open`. An officer
   must explicitly mark each one as `reviewed` or `dismissed` (with optional
   notes). Nothing is ever "auto-accepted".

The UI reminds the officer of all of this on every finding drawer:

> AI-assisted finding for human review. Not a legal determination. All
> findings require officer verification.

### Known limitations

- Gemma 4 E4B is a small model. On dense, multi-column government forms it will
  hallucinate fields. **Always verify before acting.**
- Sample workflow templates (AU Skilled Worker, US H-1B) are **illustrative
  only**. Do not use them for real casework.
- Entity normalization can incorrectly merge two people with very similar
  names. The UI shows the variant list so the officer can catch this.
- PDF rasterization at 1.5× is a demo-friendly trade-off. For production use,
  increase the scale and add upstream deskewing.
- Follow-up matching to findings uses a simple title-overlap heuristic.
- There is no authentication or RBAC — the MVP assumes a trusted local
  environment. Do not deploy this publicly as-is.

---

## Hackathon context

**Gemma 4 Good Hackathon — Civic Tech / Government Services**

Tracks targeted:

- **Main Track** — full product: dashboard, analysis pipeline, review UI,
  audit trail.
- **Safety & Trust Prize** — explainability, confidence scores, audit log,
  human-in-the-loop workflow, explicit disclaimers.
- **Ollama Prize** — 100% local Gemma 4 via Ollama, no external API calls,
  private PII never leaves the host.

---

## License

MIT.

---

## Disclaimer

Evidence, Please is a hackathon prototype. It is **not** legal advice, **not**
an immigration decision, and **not** a fraud determination. All findings are
AI-assisted and require human review. Sample workflows shipped with the demo
are illustrative and not official government requirements. Do not use this
software to make consequential decisions about real people without
qualified human review.
