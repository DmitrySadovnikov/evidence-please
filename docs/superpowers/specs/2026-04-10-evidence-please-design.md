# Evidence, Please — Design Specification

**Product:** Evidence, Please — Visa Evidence Consistency Review System
**Date:** 2026-04-10
**Hackathon:** Gemma 4 Good Hackathon (Kaggle, deadline May 18 2026)
**Tracks:** Main Track + Safety & Trust + Ollama Prize
**Developer:** Solo

---

## 1. Product Overview

A case-review tool for visa/immigration officers. Officers upload applicant documents (passport, licence, payslips, lease agreements, employment letters, education certificates, etc.). The system uses Gemma 4 running locally via Ollama to extract facts from each document, normalize entities across documents, and perform cross-document consistency analysis. It highlights contradictions, coverage gaps, unsupported claims, and generates follow-up requests — all with cited source references and confidence scores.

**Core value proposition:** Sensitive personal documents never leave the officer's machine. Frontier document intelligence with zero data exposure.

**What it is NOT:** Not a fraud detector. Not a visa decision maker. Not legal advice. It produces structured findings for human review.

## 2. Technical Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), React, shadcn/ui, Tailwind CSS |
| Backend | Next.js Server Actions + API Routes, Zod validation |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Job Queue | BullMQ + Redis 7 |
| AI Model | Gemma 4 E4B via Ollama (localhost:11434) |
| File Storage | Local disk (./uploads Docker volume) |
| Language | TypeScript (strict) throughout |
| Containerization | Docker Compose (4 services) |

## 3. Architecture

### 3.1 Docker Services

```
docker-compose.yml
├── app        — Next.js + BullMQ worker (Node 20 Alpine)
├── postgres   — PostgreSQL 16
├── redis      — Redis 7 (BullMQ job queue)
└── ollama     — Gemma 4 E4B model server
```

### 3.2 Request Flow

1. Officer interacts with React UI (Next.js App Router)
2. Server Actions handle mutations (create case, upload doc, trigger analysis)
3. Prisma ORM reads/writes PostgreSQL
4. File uploads stored to local disk volume
5. Document processing queued via BullMQ → Redis
6. Worker picks up jobs, calls Ollama (Gemma 4) for extraction + analysis
7. Results written back to PostgreSQL
8. UI polls or uses server-sent events to reflect processing status

### 3.3 Model Adapter

Pluggable interface selected via `MODEL_PROVIDER` env var:

- **OllamaAdapter** (default) — localhost:11434, Gemma 4 E4B, OpenAI-compatible API
- **RemoteAdapter** — any OpenAI-compatible endpoint (for larger models / cloud)
- **MockAdapter** — returns precomputed responses for dev/demo without Ollama

```typescript
interface ModelAdapter {
  extractFromImage(imageBuffer: Buffer, prompt: string): Promise<JSONResponse>
  analyze(prompt: string): Promise<JSONResponse>
  isAvailable(): Promise<boolean>
}
```

## 4. Database Schema

### 4.1 Configuration Layer (Seeded)

**workflow_templates** — Visa/workflow type definitions
- id, name, jurisdiction, description, version, created_at, updated_at

**workflow_requirements** — Evidence requirements per template
- id, template_id (FK), category, label, required (bool), evidence_types (text[]), claim_type, date_coverage_months, rules (JSONB), sort_order

### 4.2 Case Layer (Officer creates)

**cases** — Individual application reviews
- id, template_id (FK), applicant_name, applicant_dob, applicant_email, applicant_phone, status (draft|analyzing|reviewed|closed), completeness_score, flag_count, officer_notes, disposition, created_at, updated_at

**applicant_claims** — What the applicant claims
- id, case_id (FK), claim_type (enum), description, value (JSONB), date_from, date_to

**documents** — Uploaded files
- id, case_id (FK), filename, mime_type, file_path, file_size, page_count, doc_type (passport|licence|payslip|lease|utility_bill|employment_letter|education_cert|resume|bank_statement|other), classification_confidence, status (uploaded|processing|extracted|failed), uploaded_at

**document_pages** — Individual pages
- id, document_id (FK), page_number, image_path, raw_text, width, height

### 4.3 Analysis Layer (Gemma-generated)

**extracted_facts** — Per-document field extractions
- id, document_id (FK), page_id (FK), entity_type (person|address|employer|education|income|document_meta), field_name, field_value, date_from, date_to, confidence (float 0-1), raw_source_text, gemma_model, extraction_prompt_version

**entities** — Normalized cross-document entities
- id, case_id (FK), entity_type, canonical_value, variants (text[]), first_seen_doc_id, last_seen_doc_id, date_from, date_to

**findings** — Consistency analysis results
- id, case_id (FK), severity (critical|warning|info), finding_type (contradiction|gap|unsupported|missing|ambiguous), title, description, reasoning, requirement_id (FK nullable), source_facts (text[]), confidence (float), status (open|reviewed|dismissed), officer_comment

**follow_up_requests** — Suggested additional evidence
- id, case_id (FK), finding_id (FK nullable), request_type (document|clarification), description, suggested_doc_types (text[]), priority (high|medium|low), status (pending|resolved)

### 4.4 Audit Layer

**audit_events** — All actions logged
- id, case_id (FK), event_type (upload|analysis_start|analysis_complete|finding_reviewed|disposition_set|export), details (JSONB), created_at

**analysis_runs** — Gemma processing runs
- id, case_id (FK), status (queued|running|completed|failed), gemma_model, total_tokens, documents_processed, findings_generated, started_at, completed_at, error

## 5. Gemma 4 Pipeline

### Stage 1: Document Ingestion (no Gemma)
- PDF → page images via pdfjs-dist (Mozilla's PDF.js for Node) rendering to canvas + sharp for image optimization
- Image files stored as-is
- Metadata recorded: page count, dimensions

### Stage 2: Per-Page OCR + Classification (Gemma 4 Vision)
- One Gemma call per page image
- Input: page image (multimodal)
- Output: JSON with doc_type, classification_confidence, raw_text, extracted fields with per-field confidence
- Prompt template: `/prompts/classify-and-extract.txt`

### Stage 3: Entity Normalization (Gemma 4 Text)
- One Gemma call per case (after all docs extracted)
- Input: all extracted fields with document source refs
- Output: JSON with normalized entities (grouped same-person/address/employer, canonical values, date ranges)
- Prompt template: `/prompts/normalize-entities.txt`

### Stage 4: Cross-Document Consistency Analysis (Gemma 4 Text)
- One Gemma call per case
- Input: applicant claims, workflow requirements, normalized entities, all extracted facts
- Output: JSON with findings (type, severity, title, reasoning, source refs, confidence), follow-up requests, completeness score
- Prompt template: `/prompts/analyze-consistency.txt`

### Robustness
- JSON parsing: try parse → extract from markdown code blocks → retry with "return valid JSON only" (max 3 attempts)
- Confidence threshold: facts below 0.5 auto-flagged as ambiguous
- Token budget: chunk by entity type if context exceeds model limit
- Prompt versioning: version string stored with every extraction result

## 6. UI / Screens

### 6.1 Design System
- **Components:** shadcn/ui (Radix primitives) + Tailwind CSS
- **Color palette:** Dark sidebar (slate-900), light content (white/slate-50), red accents for stamps/critical, amber for warnings, green for consistent
- **Stamp badges:** Rotated -2deg, bold uppercase, bordered — ink stamp aesthetic. CONSISTENT / DISCREPANCY / INSUFFICIENT / REVIEWED
- **Typography:** Inter for UI, monospace for extracted data
- **Dark mode:** Default. Light mode toggle available.
- **Density:** Compact tables, generous whitespace on review screens

### 6.2 App Shell
- Left sidebar navigation (220px): Cases, Documents, Workflows, Audit Log, Settings
- Logo: Red square "E" + "Evidence, Please" wordmark
- Main content area fills remaining width

### 6.3 Screen Inventory

**Screen 1: Case Dashboard** (critical — first demo screen)
- Data table: applicant name, visa type, status badge, completeness bar, flag count, dates
- Filters by status and workflow type
- "New Case" button → creation modal (select template, enter applicant info)

**Screen 2: Case Review** (critical — main demo screen, tabbed)
- **Overview tab:** Applicant profile card, requirement checklist with coverage status, stamp verdict badges
- **Documents tab:** Grid of uploaded docs with classification badges, upload dropzone, processing status indicators
- **Timeline tab:** Visual address + employment + education timeline, gap highlighting in red
- **Findings tab:** Cards grouped by severity, each shows reasoning + source refs + officer action buttons
- **Follow-ups tab:** Generated requests for additional documents/clarification

**Screen 3: Document Viewer** (high priority)
- Split view: document page image (left), extracted fields (right)
- Confidence indicators per field
- Click finding → navigates to relevant document page

**Screen 4: Finding Detail** (high priority)
- Drawer/modal: finding title, severity stamp, reasoning, source documents with page refs, conflicting values side-by-side, confidence, officer review actions (confirm/dismiss/note)

**Screen 5: Workflow Templates** (medium priority)
- List + editor for visa workflow templates
- Name, jurisdiction, requirement list, evidence types, date coverage rules

**Screen 6: Audit Log** (low priority)
- Chronological event list, filterable by case and event type

**Screen 7: Export Report** (low priority)
- Button on case review, generates PDF/JSON report with disclaimer

## 7. Seeded Data

### 7.1 Workflow Templates

**AU Skilled Worker Visa (Subclass 189-style)** — 10 requirements
- Required: identity verification, passport, skills assessment, employment history (3+ years), payslips, English test, education certificates
- Optional: Australian residence history, health insurance, police clearance

**US Employment Visa (H-1B-style)** — 10 requirements
- Required: passport, job offer/petition, bachelor's degree, specialty occupation evidence, resume, employment letters, pay stubs, prevailing wage determination
- Optional: professional licenses, tax returns (2 years)

Both clearly labeled: "Sample workflow — not legal guidance"

### 7.2 Demo Cases

**Case A: Priya Sharma** (AU Skilled Worker, status: REVIEWED, completeness: 68%)
- 6 documents: passport, driver licence, 2x payslips, university degree, employment letter
- Findings: address mismatch (critical), employment gap Mar-Nov 2019 (warning), payslips cover 18 of 36 claimed months (warning), name+DOB consistent (info), education matches (info)

**Case B: James Chen** (US Employment Visa, status: ANALYZING, completeness: 54%)
- 5 documents: passport, resume, degree certificate, employment letter, 3x pay stubs
- Findings: resume claims 10yr vs letter shows 6yr (critical), degree Marketing vs role Software Engineer (critical), no prevailing wage docs (warning), passport valid (info), pay consistent (info)

## 8. Deliverables

1. Complete source code (Next.js full-stack TypeScript app)
2. docker-compose.yml (4 services: app, postgres, redis, ollama)
3. Dockerfile (multi-stage Node 20 Alpine build)
4. .env.example with documented defaults
5. Prisma migrations + seed script
6. /prompts directory (4 prompt templates)
7. /src/types (shared TypeScript types)
8. README.md (product overview, architecture, run steps, Gemma setup, demo guide, limitations, disclaimer)
9. PITCH.md (presentation markdown: problem, solution, walkthrough, architecture, market, risks, roadmap, impact)

## 9. Auth / Users

No real auth for hackathon. Hardcoded demo officer identity. Auth-ready middleware placeholder for future implementation.

## 10. Disclaimers (embedded in app, README, PITCH)

- "AI-assisted findings for human review — not a legal determination"
- "Sample workflows inspired by real visa categories — not official government requirements"
- "This tool does not make fraud determinations or visa decisions"
- "All findings require human officer review and confirmation"

## 11. Hackathon Track Strategy

- **Main Track** ($50K-$10K): Real-world impact, strong vision, functional product
- **Safety & Trust** ($10K): Explainable AI, auditable, human-in-the-loop, confidence scoring
- **Ollama Prize** ($10K): Gemma 4 running locally via Ollama, privacy-first architecture

Pitch angle: "Sensitive personal documents should never leave the officer's machine. Evidence, Please runs Gemma 4 locally — frontier document intelligence with zero data exposure."

## 12. Scope Boundaries

**In scope (must work for demo):**
- Full vertical slice: upload PDF → Gemma OCR → extraction → consistency analysis → findings UI
- Seeded demo cases with precomputed data
- All 7 screens at varying polish levels
- Prompt templates for all 4 pipeline stages
- Docker Compose one-command startup

**Out of scope:**
- Real user authentication
- Multi-tenant / team features
- Production file storage (S3/GCS)
- Real-time collaboration
- Email notifications
- Mobile responsive (desktop-first)
- Automated testing suite (manual QA sufficient for hackathon)
