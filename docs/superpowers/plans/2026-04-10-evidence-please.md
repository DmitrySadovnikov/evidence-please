# Evidence, Please — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-quality MVP web app for visa evidence consistency review, powered by Gemma 4 via Ollama, targeting the Gemma 4 Good Hackathon.

**Architecture:** Next.js 14 monolith (App Router + Server Actions) with Prisma ORM on PostgreSQL, BullMQ/Redis for async document processing, and a pluggable model adapter calling Gemma 4 via Ollama. Docker Compose orchestrates 4 services.

**Tech Stack:** TypeScript (strict), Next.js 14, React, shadcn/ui, Tailwind CSS, Prisma, PostgreSQL 16, BullMQ, Redis 7, Ollama, Gemma 4 E4B, Zod, Docker

**Spec:** `docs/superpowers/specs/2026-04-10-evidence-please-design.md`

**Testing approach:** Hackathon scope — manual QA, no automated test suite. Each task ends with a manual verification step.

---

## File Structure

```
evidence-please/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .env
├── .gitignore
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
├── postcss.config.mjs
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── prompts/
│   ├── classify-and-extract.txt
│   ├── normalize-entities.txt
│   ├── analyze-consistency.txt
│   └── document-classify.txt
├── uploads/                          # Docker volume, gitignored
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Root layout with sidebar
│   │   ├── page.tsx                  # Redirect to /cases
│   │   ├── globals.css               # Tailwind + custom stamp styles
│   │   ├── cases/
│   │   │   ├── page.tsx              # Case dashboard
│   │   │   └── [id]/
│   │   │       ├── page.tsx          # Case review (tabbed)
│   │   │       └── documents/
│   │   │           └── [docId]/
│   │   │               └── page.tsx  # Document viewer
│   │   ├── workflows/
│   │   │   ├── page.tsx              # Workflow template list
│   │   │   └── [id]/
│   │   │       └── page.tsx          # Workflow editor
│   │   ├── audit/
│   │   │   └── page.tsx              # Audit log
│   │   └── api/
│   │       ├── cases/
│   │       │   ├── route.ts          # GET list, POST create
│   │       │   └── [id]/
│   │       │       ├── route.ts      # GET detail, PATCH update
│   │       │       ├── analyze/
│   │       │       │   └── route.ts  # POST trigger analysis
│   │       │       ├── documents/
│   │       │       │   └── route.ts  # POST upload, GET list
│   │       │       └── export/
│   │       │           └── route.ts  # GET export report
│   │       ├── documents/
│   │       │   └── [id]/
│   │       │       ├── route.ts      # GET document detail
│   │       │       └── pages/
│   │       │           └── [pageNum]/
│   │       │               └── image/
│   │       │                   └── route.ts  # GET page image
│   │       ├── findings/
│   │       │   └── [id]/
│   │       │       └── route.ts      # PATCH review finding
│   │       ├── workflows/
│   │       │   ├── route.ts          # GET list, POST create
│   │       │   └── [id]/
│   │       │       └── route.ts      # GET detail, PATCH update
│   │       ├── audit/
│   │       │   └── route.ts          # GET audit events
│   │       └── analysis-status/
│   │           └── [caseId]/
│   │               └── route.ts      # GET SSE stream for analysis progress
│   ├── components/
│   │   ├── ui/                       # shadcn/ui components (auto-generated)
│   │   ├── layout/
│   │   │   ├── sidebar.tsx           # Left navigation
│   │   │   └── app-shell.tsx         # Shell wrapper
│   │   ├── stamps/
│   │   │   └── stamp-badge.tsx       # Ink stamp component
│   │   ├── cases/
│   │   │   ├── case-table.tsx        # Dashboard data table
│   │   │   ├── case-filters.tsx      # Status/workflow filters
│   │   │   ├── new-case-dialog.tsx   # Create case modal
│   │   │   ├── case-overview.tsx     # Overview tab content
│   │   │   ├── case-documents.tsx    # Documents tab content
│   │   │   ├── case-timeline.tsx     # Timeline tab content
│   │   │   ├── case-findings.tsx     # Findings tab content
│   │   │   ├── case-followups.tsx    # Follow-ups tab content
│   │   │   └── case-tabs.tsx         # Tab navigation wrapper
│   │   ├── documents/
│   │   │   ├── document-grid.tsx     # Document card grid
│   │   │   ├── upload-dropzone.tsx   # File upload area
│   │   │   ├── document-viewer.tsx   # Split view: image + fields
│   │   │   └── extracted-fields.tsx  # Field list with confidence
│   │   ├── findings/
│   │   │   ├── finding-card.tsx      # Finding summary card
│   │   │   ├── finding-detail.tsx    # Finding detail drawer
│   │   │   └── finding-actions.tsx   # Review/dismiss actions
│   │   ├── timeline/
│   │   │   └── evidence-timeline.tsx # Visual timeline component
│   │   ├── workflows/
│   │   │   ├── workflow-list.tsx     # Template list
│   │   │   └── workflow-editor.tsx   # Template editor form
│   │   └── audit/
│   │       └── audit-table.tsx       # Audit event table
│   ├── lib/
│   │   ├── db.ts                     # Prisma client singleton
│   │   ├── queue.ts                  # BullMQ queue + connection
│   │   ├── storage.ts               # File storage abstraction
│   │   ├── audit.ts                  # Audit event helper
│   │   └── utils.ts                  # General utilities
│   ├── services/
│   │   ├── model-adapter.ts          # ModelAdapter interface + factory
│   │   ├── ollama-adapter.ts         # Ollama implementation
│   │   ├── mock-adapter.ts           # Mock implementation
│   │   ├── document-ingestion.ts     # PDF → page images
│   │   ├── extraction.ts             # Stage 2: OCR + classify
│   │   ├── normalization.ts          # Stage 3: Entity normalization
│   │   ├── consistency-analysis.ts   # Stage 4: Cross-doc analysis
│   │   └── json-parser.ts            # Robust JSON extraction
│   ├── worker/
│   │   └── analysis-worker.ts        # BullMQ worker process
│   └── types/
│       ├── index.ts                  # Re-exports
│       ├── case.ts                   # Case-related types
│       ├── document.ts               # Document types
│       ├── extraction.ts             # Extraction/entity types
│       ├── finding.ts                # Finding types
│       ├── workflow.ts               # Workflow template types
│       └── analysis.ts               # Analysis pipeline types
├── README.md
└── PITCH.md
```

---

## Task 1: Project Scaffold + Docker + Environment

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `docker-compose.yml`, `Dockerfile`, `.env.example`, `.env`, `.gitignore`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/utils.ts`

- [ ] **Step 1: Initialize Next.js project**

```bash
cd /Users/dsadovnikov/Projects/gemma-please
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack
```

Accept defaults. This creates package.json, tsconfig.json, next.config.ts, tailwind.config.ts, postcss.config.mjs, and the src/app directory.

- [ ] **Step 2: Install dependencies**

```bash
npm install prisma @prisma/client bullmq ioredis zod sharp pdfjs-dist canvas lucide-react date-fns clsx tailwind-merge class-variance-authority @radix-ui/react-dialog @radix-ui/react-tabs @radix-ui/react-dropdown-menu @radix-ui/react-select @radix-ui/react-tooltip @radix-ui/react-slot
npm install -D @types/node tsx
```

- [ ] **Step 3: Create .env.example**

Create `.env.example`:

```env
# Database
DATABASE_URL=postgresql://evidence:evidence@localhost:5432/evidence_please

# Redis
REDIS_URL=redis://localhost:6379

# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4:4b

# Model provider: "ollama" | "mock"
MODEL_PROVIDER=mock

# File storage
UPLOAD_DIR=./uploads

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] **Step 4: Create .env (copy of .env.example)**

Copy `.env.example` to `.env` with same content.

- [ ] **Step 5: Update .gitignore**

Append to the existing `.gitignore`:

```
# Evidence Please
uploads/
.env
.superpowers/
tmp/
```

- [ ] **Step 6: Create docker-compose.yml**

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://evidence:evidence@postgres:5432/evidence_please
      REDIS_URL: redis://redis:6379
      OLLAMA_BASE_URL: http://ollama:11434
      OLLAMA_MODEL: gemma4:4b
      MODEL_PROVIDER: ${MODEL_PROVIDER:-mock}
      UPLOAD_DIR: /app/uploads
      NEXT_PUBLIC_APP_URL: http://localhost:3000
    volumes:
      - uploads:/app/uploads
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_started
    restart: unless-stopped

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: evidence
      POSTGRES_PASSWORD: evidence
      POSTGRES_DB: evidence_please
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U evidence -d evidence_please"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data

  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_models:/root/.ollama
    deploy:
      resources:
        reservations:
          memory: 8G

volumes:
  pgdata:
  redisdata:
  uploads:
  ollama_models:
```

- [ ] **Step 7: Create Dockerfile**

Create `Dockerfile`:

```dockerfile
FROM node:20-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prompts ./prompts
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
RUN mkdir -p /app/uploads && chown nextjs:nodejs /app/uploads
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]
```

- [ ] **Step 8: Update next.config.ts for standalone output**

Replace `next.config.ts` contents:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverComponentsExternalPackages: ["sharp", "pdfjs-dist", "canvas", "bullmq"],
  },
};

export default nextConfig;
```

- [ ] **Step 9: Create src/lib/utils.ts**

Create `src/lib/utils.ts`:

```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "…";
}

export function confidenceColor(confidence: number): string {
  if (confidence >= 0.8) return "text-green-600";
  if (confidence >= 0.5) return "text-amber-600";
  return "text-red-600";
}

export function severityColor(severity: string): string {
  switch (severity) {
    case "critical": return "text-red-600 bg-red-50 border-red-200";
    case "warning": return "text-amber-600 bg-amber-50 border-amber-200";
    case "info": return "text-blue-600 bg-blue-50 border-blue-200";
    default: return "text-slate-600 bg-slate-50 border-slate-200";
  }
}
```

- [ ] **Step 10: Verify scaffold builds**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: project scaffold with Next.js, Docker, and dependencies"
```

---

## Task 2: Prisma Schema + Migrations

**Files:**
- Create: `prisma/schema.prisma`
- Modify: `package.json` (add prisma seed config)

- [ ] **Step 1: Initialize Prisma**

```bash
npx prisma init
```

- [ ] **Step 2: Write the full Prisma schema**

Replace `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// --- Configuration Layer ---

model WorkflowTemplate {
  id           String   @id @default(cuid())
  name         String
  jurisdiction String
  description  String
  version      Int      @default(1)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  requirements WorkflowRequirement[]
  cases        Case[]

  @@map("workflow_templates")
}

model WorkflowRequirement {
  id                 String   @id @default(cuid())
  templateId         String   @map("template_id")
  category           String
  label              String
  required           Boolean  @default(true)
  evidenceTypes      String[] @map("evidence_types")
  claimType          String?  @map("claim_type")
  dateCoverageMonths Int?     @map("date_coverage_months")
  rules              Json?
  sortOrder          Int      @default(0) @map("sort_order")

  template WorkflowTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  findings Finding[]

  @@map("workflow_requirements")
}

// --- Case Layer ---

enum CaseStatus {
  draft
  analyzing
  reviewed
  closed
}

model Case {
  id                String     @id @default(cuid())
  templateId        String     @map("template_id")
  applicantName     String     @map("applicant_name")
  applicantDob      DateTime?  @map("applicant_dob")
  applicantEmail    String?    @map("applicant_email")
  applicantPhone    String?    @map("applicant_phone")
  status            CaseStatus @default(draft)
  completenessScore Float?     @map("completeness_score")
  flagCount         Int        @default(0) @map("flag_count")
  officerNotes      String?    @map("officer_notes")
  disposition       String?
  createdAt         DateTime   @default(now()) @map("created_at")
  updatedAt         DateTime   @updatedAt @map("updated_at")

  template       WorkflowTemplate  @relation(fields: [templateId], references: [id])
  claims         ApplicantClaim[]
  documents      Document[]
  entities       Entity[]
  findings       Finding[]
  followUps      FollowUpRequest[]
  auditEvents    AuditEvent[]
  analysisRuns   AnalysisRun[]

  @@map("cases")
}

enum ClaimType {
  identity
  address_history
  employment_history
  education
  income
  residence_duration
  language_proficiency
  other
}

model ApplicantClaim {
  id          String    @id @default(cuid())
  caseId      String    @map("case_id")
  claimType   ClaimType @map("claim_type")
  description String
  value       Json?
  dateFrom    DateTime? @map("date_from")
  dateTo      DateTime? @map("date_to")

  case Case @relation(fields: [caseId], references: [id], onDelete: Cascade)

  @@map("applicant_claims")
}

enum DocType {
  passport
  licence
  payslip
  lease
  utility_bill
  employment_letter
  education_cert
  resume
  bank_statement
  skills_assessment
  language_test
  police_clearance
  health_insurance
  tax_return
  other
}

enum DocumentStatus {
  uploaded
  processing
  extracted
  failed
}

model Document {
  id                       String         @id @default(cuid())
  caseId                   String         @map("case_id")
  filename                 String
  mimeType                 String         @map("mime_type")
  filePath                 String         @map("file_path")
  fileSize                 Int            @map("file_size")
  pageCount                Int?           @map("page_count")
  docType                  DocType?       @map("doc_type")
  classificationConfidence Float?         @map("classification_confidence")
  status                   DocumentStatus @default(uploaded)
  uploadedAt               DateTime       @default(now()) @map("uploaded_at")

  case           Case             @relation(fields: [caseId], references: [id], onDelete: Cascade)
  pages          DocumentPage[]
  extractedFacts ExtractedFact[]

  @@map("documents")
}

model DocumentPage {
  id         String @id @default(cuid())
  documentId String @map("document_id")
  pageNumber Int    @map("page_number")
  imagePath  String @map("image_path")
  rawText    String? @map("raw_text")
  width      Int?
  height     Int?

  document       Document        @relation(fields: [documentId], references: [id], onDelete: Cascade)
  extractedFacts ExtractedFact[]

  @@map("document_pages")
}

// --- Analysis Layer ---

enum EntityType {
  person
  address
  employer
  education
  income
  document_meta
}

model ExtractedFact {
  id                     String     @id @default(cuid())
  documentId             String     @map("document_id")
  pageId                 String?    @map("page_id")
  entityType             EntityType @map("entity_type")
  fieldName              String     @map("field_name")
  fieldValue             String     @map("field_value")
  dateFrom               DateTime?  @map("date_from")
  dateTo                 DateTime?  @map("date_to")
  confidence             Float
  rawSourceText          String?    @map("raw_source_text")
  gemmaModel             String?    @map("gemma_model")
  extractionPromptVersion String?   @map("extraction_prompt_version")

  document Document      @relation(fields: [documentId], references: [id], onDelete: Cascade)
  page     DocumentPage? @relation(fields: [pageId], references: [id])

  @@map("extracted_facts")
}

model Entity {
  id              String     @id @default(cuid())
  caseId          String     @map("case_id")
  entityType      EntityType @map("entity_type")
  canonicalValue  String     @map("canonical_value")
  variants        String[]
  firstSeenDocId  String?    @map("first_seen_doc_id")
  lastSeenDocId   String?    @map("last_seen_doc_id")
  dateFrom        DateTime?  @map("date_from")
  dateTo          DateTime?  @map("date_to")

  case Case @relation(fields: [caseId], references: [id], onDelete: Cascade)

  @@map("entities")
}

enum FindingSeverity {
  critical
  warning
  info
}

enum FindingType {
  contradiction
  gap
  unsupported
  missing
  ambiguous
}

enum FindingStatus {
  open
  reviewed
  dismissed
}

model Finding {
  id             String          @id @default(cuid())
  caseId         String          @map("case_id")
  severity       FindingSeverity
  findingType    FindingType     @map("finding_type")
  title          String
  description    String
  reasoning      String
  requirementId  String?         @map("requirement_id")
  sourceFacts    String[]        @map("source_facts")
  confidence     Float
  status         FindingStatus   @default(open)
  officerComment String?         @map("officer_comment")

  case        Case                 @relation(fields: [caseId], references: [id], onDelete: Cascade)
  requirement WorkflowRequirement? @relation(fields: [requirementId], references: [id])
  followUps   FollowUpRequest[]

  @@map("findings")
}

enum FollowUpPriority {
  high
  medium
  low
}

enum FollowUpStatus {
  pending
  resolved
}

model FollowUpRequest {
  id               String           @id @default(cuid())
  caseId           String           @map("case_id")
  findingId        String?          @map("finding_id")
  requestType      String           @map("request_type")
  description      String
  suggestedDocTypes String[]        @map("suggested_doc_types")
  priority         FollowUpPriority @default(medium)
  status           FollowUpStatus   @default(pending)

  case    Case     @relation(fields: [caseId], references: [id], onDelete: Cascade)
  finding Finding? @relation(fields: [findingId], references: [id])

  @@map("follow_up_requests")
}

// --- Audit Layer ---

model AuditEvent {
  id        String   @id @default(cuid())
  caseId    String?  @map("case_id")
  eventType String   @map("event_type")
  details   Json?
  createdAt DateTime @default(now()) @map("created_at")

  case Case? @relation(fields: [caseId], references: [id], onDelete: Cascade)

  @@map("audit_events")
}

enum AnalysisStatus {
  queued
  running
  completed
  failed
}

model AnalysisRun {
  id                  String         @id @default(cuid())
  caseId              String         @map("case_id")
  status              AnalysisStatus @default(queued)
  gemmaModel          String?        @map("gemma_model")
  totalTokens         Int?           @map("total_tokens")
  documentsProcessed  Int?           @map("documents_processed")
  findingsGenerated   Int?           @map("findings_generated")
  startedAt           DateTime?      @map("started_at")
  completedAt         DateTime?      @map("completed_at")
  error               String?

  case Case @relation(fields: [caseId], references: [id], onDelete: Cascade)

  @@map("analysis_runs")
}
```

- [ ] **Step 3: Create Prisma client singleton**

Create `src/lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

- [ ] **Step 4: Generate client and run migration**

```bash
npx prisma migrate dev --name init
```

Expected: migration created and applied. Requires PostgreSQL running locally or via Docker:

```bash
docker compose up postgres -d
```

- [ ] **Step 5: Add prisma seed config to package.json**

Add to `package.json`:

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: Prisma schema with all 12 tables and initial migration"
```

---

## Task 3: Shared TypeScript Types

**Files:**
- Create: `src/types/index.ts`, `src/types/case.ts`, `src/types/document.ts`, `src/types/extraction.ts`, `src/types/finding.ts`, `src/types/workflow.ts`, `src/types/analysis.ts`

- [ ] **Step 1: Create src/types/workflow.ts**

```typescript
import { z } from "zod";

export const workflowTemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  jurisdiction: z.string().min(1),
  description: z.string(),
  version: z.number().int().positive(),
});

export const workflowRequirementSchema = z.object({
  id: z.string(),
  templateId: z.string(),
  category: z.string(),
  label: z.string(),
  required: z.boolean(),
  evidenceTypes: z.array(z.string()),
  claimType: z.string().nullable(),
  dateCoverageMonths: z.number().nullable(),
  rules: z.any().nullable(),
  sortOrder: z.number(),
});

export type WorkflowTemplate = z.infer<typeof workflowTemplateSchema>;
export type WorkflowRequirement = z.infer<typeof workflowRequirementSchema>;

export const createWorkflowSchema = z.object({
  name: z.string().min(1, "Name is required"),
  jurisdiction: z.string().min(1, "Jurisdiction is required"),
  description: z.string().min(1, "Description is required"),
});
```

- [ ] **Step 2: Create src/types/case.ts**

```typescript
import { z } from "zod";

export const caseStatusValues = ["draft", "analyzing", "reviewed", "closed"] as const;
export type CaseStatusType = (typeof caseStatusValues)[number];

export const claimTypeValues = [
  "identity", "address_history", "employment_history", "education",
  "income", "residence_duration", "language_proficiency", "other",
] as const;
export type ClaimTypeValue = (typeof claimTypeValues)[number];

export const createCaseSchema = z.object({
  templateId: z.string().min(1, "Workflow template is required"),
  applicantName: z.string().min(1, "Applicant name is required"),
  applicantDob: z.string().optional(),
  applicantEmail: z.string().email().optional().or(z.literal("")),
  applicantPhone: z.string().optional(),
});

export const addClaimSchema = z.object({
  claimType: z.enum(claimTypeValues),
  description: z.string().min(1),
  value: z.any().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export type CreateCaseInput = z.infer<typeof createCaseSchema>;
export type AddClaimInput = z.infer<typeof addClaimSchema>;
```

- [ ] **Step 3: Create src/types/document.ts**

```typescript
import { z } from "zod";

export const docTypeValues = [
  "passport", "licence", "payslip", "lease", "utility_bill",
  "employment_letter", "education_cert", "resume", "bank_statement",
  "skills_assessment", "language_test", "police_clearance",
  "health_insurance", "tax_return", "other",
] as const;
export type DocTypeValue = (typeof docTypeValues)[number];

export const documentStatusValues = ["uploaded", "processing", "extracted", "failed"] as const;
export type DocumentStatusType = (typeof documentStatusValues)[number];

export const documentPageSchema = z.object({
  id: z.string(),
  pageNumber: z.number(),
  imagePath: z.string(),
  rawText: z.string().nullable(),
  width: z.number().nullable(),
  height: z.number().nullable(),
});

export type DocumentPage = z.infer<typeof documentPageSchema>;
```

- [ ] **Step 4: Create src/types/extraction.ts**

```typescript
import { z } from "zod";

export const entityTypeValues = [
  "person", "address", "employer", "education", "income", "document_meta",
] as const;
export type EntityTypeValue = (typeof entityTypeValues)[number];

export const extractedFieldSchema = z.object({
  name: z.string(),
  value: z.string(),
  confidence: z.number().min(0).max(1),
});

export const pageExtractionResultSchema = z.object({
  doc_type: z.string(),
  classification_confidence: z.number().min(0).max(1),
  raw_text: z.string(),
  language: z.string().optional(),
  fields: z.array(extractedFieldSchema),
});

export const normalizedEntitySchema = z.object({
  type: z.string(),
  canonical: z.string(),
  variants: z.array(z.string()),
  sources: z.array(z.object({
    doc_id: z.string(),
    page: z.number().optional(),
  })),
  date_from: z.string().nullable().optional(),
  date_to: z.string().nullable().optional(),
});

export const normalizationResultSchema = z.object({
  entities: z.array(normalizedEntitySchema),
});

export type ExtractedField = z.infer<typeof extractedFieldSchema>;
export type PageExtractionResult = z.infer<typeof pageExtractionResultSchema>;
export type NormalizedEntity = z.infer<typeof normalizedEntitySchema>;
export type NormalizationResult = z.infer<typeof normalizationResultSchema>;
```

- [ ] **Step 5: Create src/types/finding.ts**

```typescript
import { z } from "zod";

export const findingSeverityValues = ["critical", "warning", "info"] as const;
export const findingTypeValues = ["contradiction", "gap", "unsupported", "missing", "ambiguous"] as const;
export const findingStatusValues = ["open", "reviewed", "dismissed"] as const;

export type FindingSeverityType = (typeof findingSeverityValues)[number];
export type FindingTypeType = (typeof findingTypeValues)[number];
export type FindingStatusType = (typeof findingStatusValues)[number];

export const consistencyFindingSchema = z.object({
  type: z.string(),
  severity: z.string(),
  title: z.string(),
  description: z.string(),
  reasoning: z.string(),
  sources: z.array(z.object({
    doc_id: z.string(),
    page: z.number().optional(),
  })),
  confidence: z.number().min(0).max(1),
});

export const followUpSchema = z.object({
  type: z.enum(["document", "clarification"]),
  description: z.string(),
  suggested_doc_types: z.array(z.string()).optional(),
  priority: z.enum(["high", "medium", "low"]),
});

export const consistencyResultSchema = z.object({
  findings: z.array(consistencyFindingSchema),
  follow_ups: z.array(followUpSchema),
  completeness_score: z.number().min(0).max(1),
});

export const reviewFindingSchema = z.object({
  status: z.enum(["reviewed", "dismissed"]),
  officerComment: z.string().optional(),
});

export type ConsistencyFinding = z.infer<typeof consistencyFindingSchema>;
export type ConsistencyResult = z.infer<typeof consistencyResultSchema>;
export type ReviewFindingInput = z.infer<typeof reviewFindingSchema>;
```

- [ ] **Step 6: Create src/types/analysis.ts**

```typescript
export const analysisStatusValues = ["queued", "running", "completed", "failed"] as const;
export type AnalysisStatusType = (typeof analysisStatusValues)[number];

export interface AnalysisProgress {
  runId: string;
  status: AnalysisStatusType;
  stage: "ingestion" | "extraction" | "normalization" | "analysis" | "complete";
  documentsProcessed: number;
  totalDocuments: number;
  currentDocument?: string;
  message?: string;
}
```

- [ ] **Step 7: Create src/types/index.ts**

```typescript
export * from "./case";
export * from "./document";
export * from "./extraction";
export * from "./finding";
export * from "./workflow";
export * from "./analysis";
```

- [ ] **Step 8: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 9: Commit**

```bash
git add src/types/
git commit -m "feat: shared TypeScript types with Zod schemas"
```

---

## Task 4: Prompt Templates + Model Adapter

**Files:**
- Create: `prompts/classify-and-extract.txt`, `prompts/normalize-entities.txt`, `prompts/analyze-consistency.txt`, `prompts/document-classify.txt`, `src/services/model-adapter.ts`, `src/services/ollama-adapter.ts`, `src/services/mock-adapter.ts`, `src/services/json-parser.ts`

- [ ] **Step 1: Create prompts/classify-and-extract.txt**

```text
You are a document analysis assistant for visa case review. Your task is to examine a document page image, determine what type of document it is, extract all visible text, and identify structured fields.

You must return ONLY valid JSON with no additional text. Do not wrap in markdown code blocks.

Return this exact JSON structure:
{
  "doc_type": "passport|licence|payslip|lease|utility_bill|employment_letter|education_cert|resume|bank_statement|skills_assessment|language_test|police_clearance|health_insurance|tax_return|other",
  "classification_confidence": 0.0 to 1.0,
  "raw_text": "all visible text on the page, preserving layout where possible",
  "language": "ISO 639-1 code",
  "fields": [
    {
      "name": "field name in snake_case (e.g. full_name, date_of_birth, address, employer_name, pay_period, amount, issue_date, expiry_date, institution_name, qualification, license_number)",
      "value": "extracted value as string",
      "confidence": 0.0 to 1.0
    }
  ]
}

Extract ALL visible fields. Common fields by document type:
- Passport: full_name, date_of_birth, nationality, passport_number, issue_date, expiry_date, place_of_birth, gender
- Driver licence: full_name, date_of_birth, address, licence_number, issue_date, expiry_date, state
- Payslip: employer_name, employee_name, pay_period_start, pay_period_end, gross_pay, net_pay, tax_withheld, position
- Lease/rental: tenant_name, landlord_name, property_address, lease_start, lease_end, rent_amount
- Utility bill: account_holder, service_address, billing_period, amount_due, provider_name
- Employment letter: employee_name, employer_name, position, start_date, end_date, salary
- Education cert: student_name, institution_name, qualification, field_of_study, graduation_date, date_awarded
- Resume: full_name, email, phone, address, and employment_entry / education_entry for each listed item
- Bank statement: account_holder, bank_name, statement_period_start, statement_period_end, opening_balance, closing_balance

Be precise. If a field is partially visible or uncertain, still extract it but set confidence below 0.7.
```

- [ ] **Step 2: Create prompts/normalize-entities.txt**

```text
You are an entity normalization assistant for visa case review. You receive extracted fields from multiple documents belonging to one applicant. Your job is to group related fields into normalized entities, reconciling different spellings, formats, and representations.

You must return ONLY valid JSON with no additional text.

Input format: An array of extracted facts, each with document_id, page_number, field_name, field_value, and confidence.

Return this exact JSON structure:
{
  "entities": [
    {
      "type": "person|address|employer|education|income|document_meta",
      "canonical": "the best/most complete version of this entity",
      "variants": ["all different representations seen across documents"],
      "sources": [
        {"doc_id": "document_id", "page": 1}
      ],
      "date_from": "YYYY-MM-DD or null",
      "date_to": "YYYY-MM-DD or null"
    }
  ]
}

Normalization rules:
- PERSON: Group all name variants. Use the most complete/formal version as canonical. Include DOB, gender if found.
- ADDRESS: Normalize formatting (e.g., "St" vs "Street", "Apt" vs "Unit"). Same physical address = one entity even if formatted differently. Include date ranges when the person lived there.
- EMPLOYER: Group by company. "Acme Corp", "Acme Corporation", "ACME CORP PTY LTD" are the same employer. Include position and date ranges.
- EDUCATION: Group by institution + qualification. Include graduation/award dates.
- INCOME: Group pay records by employer and time period. Note amounts and frequency.
- DOCUMENT_META: Issue dates, expiry dates, document numbers for identity documents.

Be conservative: only merge entities you are confident refer to the same real-world thing. If unsure, keep them separate.
```

- [ ] **Step 3: Create prompts/analyze-consistency.txt**

```text
You are an evidence consistency analyst for visa case review. You analyze normalized entities and extracted facts from an applicant's documents to identify contradictions, gaps, unsupported claims, and missing evidence.

IMPORTANT: You do NOT make legal determinations or fraud accusations. You identify factual inconsistencies and evidence gaps for a human officer to review.

You must return ONLY valid JSON with no additional text.

Input: You will receive:
1. Applicant claims (what the applicant states)
2. Workflow requirements (what evidence is needed for this visa type)
3. Normalized entities (grouped data from all documents)
4. Extracted facts (raw data with document source references)

Return this exact JSON structure:
{
  "findings": [
    {
      "type": "contradiction|gap|unsupported|missing|ambiguous",
      "severity": "critical|warning|info",
      "title": "Short descriptive title",
      "description": "Detailed explanation of the finding",
      "reasoning": "Step-by-step reasoning citing specific documents. Example: 'Document A (passport, page 1) shows DOB as 1990-03-15, while Document B (driver licence, page 1) shows DOB as 1990-03-05. These dates differ by 10 days.'",
      "sources": [
        {"doc_id": "document_id", "page": 1}
      ],
      "confidence": 0.0 to 1.0
    }
  ],
  "follow_ups": [
    {
      "type": "document|clarification",
      "description": "What additional evidence or clarification is needed",
      "suggested_doc_types": ["utility_bill", "bank_statement"],
      "priority": "high|medium|low"
    }
  ],
  "completeness_score": 0.0 to 1.0
}

Finding types:
- contradiction: Two or more documents show conflicting information (e.g., different addresses, different DOBs, different employers for same period)
- gap: A time period that should be covered by evidence is not (e.g., employment gap, address history gap)
- unsupported: Applicant claims something but evidence only partially supports it (e.g., claims 10 years experience but evidence shows 6)
- missing: A required document or evidence category is not present at all
- ambiguous: Extracted data is unclear and needs human verification

Severity:
- critical: Direct contradictions in identity or key claims, major unsupported claims
- warning: Coverage gaps, partial support, minor inconsistencies
- info: Observations worth noting but not concerning (e.g., name format differences that are normal)

Completeness score: What percentage of the workflow requirements are adequately supported by evidence? 1.0 = fully covered, 0.0 = no evidence at all.

Always cite specific documents and page numbers in reasoning. Never speculate about intent or fraud.
```

- [ ] **Step 4: Create prompts/document-classify.txt**

```text
You are a document classifier for visa case review. Given a document page image, determine what type of document this is.

You must return ONLY valid JSON with no additional text.

{
  "doc_type": "passport|licence|payslip|lease|utility_bill|employment_letter|education_cert|resume|bank_statement|skills_assessment|language_test|police_clearance|health_insurance|tax_return|other",
  "confidence": 0.0 to 1.0,
  "reasoning": "Brief explanation of why you classified it this way"
}
```

- [ ] **Step 5: Create src/services/json-parser.ts**

```typescript
export function parseJsonResponse(text: string): unknown {
  // Try direct parse
  try {
    return JSON.parse(text);
  } catch {
    // Try extracting from markdown code blocks
    const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch {
        // Fall through
      }
    }

    // Try finding JSON object/array in the text
    const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch {
        // Fall through
      }
    }

    throw new Error(`Failed to parse JSON from response: ${text.slice(0, 200)}`);
  }
}

export function validateAndParse<T>(
  text: string,
  schema: { parse: (data: unknown) => T }
): T {
  const parsed = parseJsonResponse(text);
  return schema.parse(parsed);
}
```

- [ ] **Step 6: Create src/services/model-adapter.ts**

```typescript
export interface ModelResponse {
  text: string;
  tokensUsed?: number;
}

export interface ModelAdapter {
  extractFromImage(imageBase64: string, prompt: string): Promise<ModelResponse>;
  analyze(prompt: string): Promise<ModelResponse>;
  isAvailable(): Promise<boolean>;
  readonly modelName: string;
}

export async function callWithRetry(
  fn: () => Promise<ModelResponse>,
  retryPrompt: string,
  maxRetries: number = 3
): Promise<ModelResponse> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries - 1) {
        console.warn(`Model call attempt ${attempt + 1} failed: ${lastError.message}. Retrying...`);
      }
    }
  }

  throw lastError ?? new Error("All retry attempts failed");
}

export function getModelAdapter(): ModelAdapter {
  const provider = process.env.MODEL_PROVIDER || "mock";

  switch (provider) {
    case "ollama": {
      const { OllamaAdapter } = require("./ollama-adapter");
      return new OllamaAdapter();
    }
    case "mock": {
      const { MockAdapter } = require("./mock-adapter");
      return new MockAdapter();
    }
    default:
      throw new Error(`Unknown MODEL_PROVIDER: ${provider}. Use "ollama" or "mock".`);
  }
}
```

- [ ] **Step 7: Create src/services/ollama-adapter.ts**

```typescript
import { ModelAdapter, ModelResponse } from "./model-adapter";

export class OllamaAdapter implements ModelAdapter {
  private baseUrl: string;
  readonly modelName: string;

  constructor() {
    this.baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
    this.modelName = process.env.OLLAMA_MODEL || "gemma4:4b";
  }

  async extractFromImage(imageBase64: string, prompt: string): Promise<ModelResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.modelName,
        messages: [
          {
            role: "user",
            content: prompt,
            images: [imageBase64],
          },
        ],
        stream: false,
        format: "json",
        options: {
          temperature: 0.1,
          num_predict: 4096,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return {
      text: data.message?.content ?? "",
      tokensUsed: (data.eval_count ?? 0) + (data.prompt_eval_count ?? 0),
    };
  }

  async analyze(prompt: string): Promise<ModelResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.modelName,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: false,
        format: "json",
        options: {
          temperature: 0.1,
          num_predict: 8192,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return {
      text: data.message?.content ?? "",
      tokensUsed: (data.eval_count ?? 0) + (data.prompt_eval_count ?? 0),
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return false;
      const data = await response.json();
      const models = data.models ?? [];
      return models.some((m: { name: string }) => m.name.startsWith(this.modelName.split(":")[0]));
    } catch {
      return false;
    }
  }
}
```

- [ ] **Step 8: Create src/services/mock-adapter.ts**

```typescript
import { ModelAdapter, ModelResponse } from "./model-adapter";

const MOCK_EXTRACTION: Record<string, object> = {
  passport: {
    doc_type: "passport",
    classification_confidence: 0.96,
    raw_text: "COMMONWEALTH OF AUSTRALIA\nPASSPORT\nSurname: SHARMA\nGiven names: PRIYA ANANYA\nNationality: AUSTRALIAN\nDate of birth: 15 MAR 1992\nSex: F\nPlace of birth: MUMBAI, INDIA\nDate of issue: 22 JUN 2021\nDate of expiry: 22 JUN 2031\nPassport No: PA1234567",
    language: "en",
    fields: [
      { name: "full_name", value: "Priya Ananya Sharma", confidence: 0.98 },
      { name: "date_of_birth", value: "1992-03-15", confidence: 0.97 },
      { name: "nationality", value: "Australian", confidence: 0.99 },
      { name: "passport_number", value: "PA1234567", confidence: 0.99 },
      { name: "issue_date", value: "2021-06-22", confidence: 0.95 },
      { name: "expiry_date", value: "2031-06-22", confidence: 0.95 },
      { name: "place_of_birth", value: "Mumbai, India", confidence: 0.94 },
      { name: "gender", value: "Female", confidence: 0.99 },
    ],
  },
  default: {
    doc_type: "other",
    classification_confidence: 0.5,
    raw_text: "Document text extracted by mock adapter",
    language: "en",
    fields: [
      { name: "detected_text", value: "Sample extracted text", confidence: 0.6 },
    ],
  },
};

const MOCK_NORMALIZATION = {
  entities: [
    {
      type: "person",
      canonical: "Priya Ananya Sharma",
      variants: ["Priya Sharma", "P. A. Sharma", "SHARMA, PRIYA ANANYA"],
      sources: [{ doc_id: "mock-passport", page: 1 }, { doc_id: "mock-licence", page: 1 }],
      date_from: null,
      date_to: null,
    },
    {
      type: "address",
      canonical: "42 Smith Street, Melbourne VIC 3000",
      variants: ["42 Smith St, Melbourne VIC 3000", "42 Smith Street, Melbourne, Victoria 3000"],
      sources: [{ doc_id: "mock-licence", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      date_from: "2020-01-15",
      date_to: null,
    },
    {
      type: "address",
      canonical: "15 Queen Road, Sydney NSW 2000",
      variants: ["15 Queen Rd, Sydney NSW 2000"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }],
      date_from: "2017-06-01",
      date_to: "2019-12-31",
    },
    {
      type: "employer",
      canonical: "TechCorp Australia Pty Ltd",
      variants: ["TechCorp Australia", "TECHCORP AUSTRALIA PTY LTD"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      date_from: "2020-01-15",
      date_to: null,
    },
    {
      type: "employer",
      canonical: "DataSoft Solutions",
      variants: ["DataSoft Solutions Pty Ltd"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }],
      date_from: "2017-06-01",
      date_to: "2019-02-28",
    },
    {
      type: "education",
      canonical: "Bachelor of Computer Science — University of Melbourne",
      variants: ["B.CompSci, University of Melbourne"],
      sources: [{ doc_id: "mock-degree", page: 1 }],
      date_from: "2010-03-01",
      date_to: "2013-12-15",
    },
  ],
};

const MOCK_CONSISTENCY = {
  findings: [
    {
      type: "contradiction",
      severity: "critical",
      title: "Address mismatch between driver licence and employment letter",
      description: "The address on the driver licence (42 Smith Street, Melbourne VIC 3000) does not match the address on the employment letter (15 Queen Road, Sydney NSW 2000). The employment letter covers a period ending December 2019, while the licence was issued in 2020, suggesting a possible move. However, the applicant has not provided evidence of Sydney residence.",
      reasoning: "Document: Driver Licence (page 1) shows address as '42 Smith Street, Melbourne VIC 3000'. Document: Employment Letter (page 1) shows employee address as '15 Queen Road, Sydney NSW 2000' for the period June 2017 to February 2019. These are different cities (Melbourne vs Sydney). The licence issue date of January 2020 is after the employment letter period ended, suggesting a relocation, but no rental agreement or utility bill confirms Sydney residence during 2017-2019.",
      sources: [{ doc_id: "mock-licence", page: 1 }, { doc_id: "mock-employment-letter", page: 1 }],
      confidence: 0.92,
    },
    {
      type: "gap",
      severity: "warning",
      title: "Employment gap: March 2019 to November 2019",
      description: "There is an 8-month gap between the end of employment at DataSoft Solutions (February 2019) and the claimed start at TechCorp Australia. No payslips, employment letters, or other documents cover this period.",
      reasoning: "Employment letter states DataSoft Solutions employment ended February 2019. Payslips from TechCorp Australia begin from November 2019. No evidence covers the period March 2019 to October 2019 — an 8-month gap in the employment timeline.",
      sources: [{ doc_id: "mock-employment-letter", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      confidence: 0.88,
    },
    {
      type: "unsupported",
      severity: "warning",
      title: "Payslips cover only 18 of claimed 36 months of employment",
      description: "The applicant claims 3+ years of skilled employment, but payslip evidence only covers 18 months. Additional payslips or employment verification is needed for the remaining period.",
      reasoning: "Workflow requires 36 months of employment evidence. Available payslips from TechCorp cover November 2019 to present (approximately 18 months of evidence provided). The remaining 18 months are not supported by payslip evidence.",
      sources: [{ doc_id: "mock-payslip-1", page: 1 }, { doc_id: "mock-payslip-2", page: 1 }],
      confidence: 0.85,
    },
    {
      type: "missing",
      severity: "warning",
      title: "No English language test results provided",
      description: "The AU Skilled Worker workflow requires English language test results (e.g., IELTS, PTE). No such document has been uploaded.",
      reasoning: "Workflow requirement 'English language test results' is marked as required. No documents of type 'language_test' have been uploaded for this case.",
      sources: [],
      confidence: 0.99,
    },
    {
      type: "ambiguous",
      severity: "info",
      title: "Name appears in multiple formats across documents",
      description: "The applicant's name appears as 'Priya Ananya Sharma' (passport), 'Priya Sharma' (payslips), and 'P. A. Sharma' (employment letter). These likely refer to the same person but officer should confirm.",
      reasoning: "Passport (page 1): 'Priya Ananya Sharma'. Payslip (page 1): 'Priya Sharma'. Employment letter (page 1): 'P. A. Sharma'. All documents share the surname 'Sharma' and first name initial 'P'. Middle name 'Ananya' matches initial 'A'. High confidence these are the same person.",
      sources: [{ doc_id: "mock-passport", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }, { doc_id: "mock-employment-letter", page: 1 }],
      confidence: 0.95,
    },
  ],
  follow_ups: [
    {
      type: "document",
      description: "Please provide evidence covering the employment period March 2019 to October 2019 (e.g., employment letter, payslips, or statutory declaration explaining the gap).",
      suggested_doc_types: ["employment_letter", "payslip"],
      priority: "high",
    },
    {
      type: "document",
      description: "Please provide English language test results (IELTS, PTE Academic, or equivalent).",
      suggested_doc_types: ["language_test"],
      priority: "high",
    },
    {
      type: "document",
      description: "Please provide rental agreement or utility bills confirming Sydney residence during 2017-2019 period.",
      suggested_doc_types: ["lease", "utility_bill"],
      priority: "medium",
    },
    {
      type: "document",
      description: "Please provide additional payslips to cover the full 36-month employment claim.",
      suggested_doc_types: ["payslip"],
      priority: "medium",
    },
  ],
  completeness_score: 0.68,
};

export class MockAdapter implements ModelAdapter {
  readonly modelName = "mock-gemma4-e4b";

  async extractFromImage(_imageBase64: string, _prompt: string): Promise<ModelResponse> {
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Return a random document type extraction for variety
    const types = Object.keys(MOCK_EXTRACTION).filter((k) => k !== "default");
    const randomType = types[Math.floor(Math.random() * types.length)] || "default";
    const result = MOCK_EXTRACTION[randomType] ?? MOCK_EXTRACTION.default;

    return {
      text: JSON.stringify(result),
      tokensUsed: 250,
    };
  }

  async analyze(prompt: string): Promise<ModelResponse> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Determine which stage based on prompt content
    if (prompt.includes("normalize") || prompt.includes("Normalize")) {
      return {
        text: JSON.stringify(MOCK_NORMALIZATION),
        tokensUsed: 500,
      };
    }

    return {
      text: JSON.stringify(MOCK_CONSISTENCY),
      tokensUsed: 1200,
    };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
```

- [ ] **Step 9: Verify compilation**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 10: Commit**

```bash
git add prompts/ src/services/ src/types/
git commit -m "feat: prompt templates, model adapter (Ollama + Mock), JSON parser"
```

---

## Task 5: Document Processing Pipeline + Worker

**Files:**
- Create: `src/services/document-ingestion.ts`, `src/services/extraction.ts`, `src/services/normalization.ts`, `src/services/consistency-analysis.ts`, `src/lib/queue.ts`, `src/lib/storage.ts`, `src/lib/audit.ts`, `src/worker/analysis-worker.ts`

- [ ] **Step 1: Create src/lib/storage.ts**

```typescript
import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

export async function ensureUploadDir(subdir?: string): Promise<string> {
  const dir = subdir ? join(UPLOAD_DIR, subdir) : UPLOAD_DIR;
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

export async function saveFile(
  caseId: string,
  filename: string,
  data: Buffer
): Promise<string> {
  const dir = await ensureUploadDir(caseId);
  const filePath = join(dir, filename);
  await writeFile(filePath, data);
  return filePath;
}

export async function savePageImage(
  caseId: string,
  documentId: string,
  pageNumber: number,
  data: Buffer
): Promise<string> {
  const dir = await ensureUploadDir(join(caseId, documentId, "pages"));
  const filePath = join(dir, `page-${pageNumber}.png`);
  await writeFile(filePath, data);
  return filePath;
}

export async function readFileBuffer(filePath: string): Promise<Buffer> {
  return readFile(filePath);
}

export async function deleteFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch {
    // Ignore if file doesn't exist
  }
}

export function getUploadDir(): string {
  return UPLOAD_DIR;
}
```

- [ ] **Step 2: Create src/lib/audit.ts**

```typescript
import { db } from "./db";

export async function logAuditEvent(
  caseId: string | null,
  eventType: string,
  details?: Record<string, unknown>
): Promise<void> {
  await db.auditEvent.create({
    data: {
      caseId,
      eventType,
      details: details ?? undefined,
    },
  });
}
```

- [ ] **Step 3: Create src/lib/queue.ts**

```typescript
import { Queue, Worker, Job } from "bullmq";
import IORedis from "ioredis";

let connection: IORedis | null = null;

export function getRedisConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export const ANALYSIS_QUEUE_NAME = "analysis";

let analysisQueue: Queue | null = null;

export function getAnalysisQueue(): Queue {
  if (!analysisQueue) {
    analysisQueue = new Queue(ANALYSIS_QUEUE_NAME, {
      connection: getRedisConnection(),
    });
  }
  return analysisQueue;
}

export interface AnalysisJobData {
  caseId: string;
  runId: string;
}

export async function enqueueAnalysis(caseId: string, runId: string): Promise<void> {
  const queue = getAnalysisQueue();
  await queue.add("analyze-case", { caseId, runId } satisfies AnalysisJobData, {
    attempts: 1,
    removeOnComplete: 100,
    removeOnFail: 50,
  });
}
```

- [ ] **Step 4: Create src/services/document-ingestion.ts**

```typescript
import { readFileBuffer, savePageImage } from "@/lib/storage";
import sharp from "sharp";

export interface IngestedPage {
  pageNumber: number;
  imagePath: string;
  width: number;
  height: number;
}

export async function ingestDocument(
  caseId: string,
  documentId: string,
  filePath: string,
  mimeType: string
): Promise<IngestedPage[]> {
  if (mimeType === "application/pdf") {
    return ingestPdf(caseId, documentId, filePath);
  }

  if (mimeType.startsWith("image/")) {
    return ingestImage(caseId, documentId, filePath);
  }

  throw new Error(`Unsupported mime type: ${mimeType}`);
}

async function ingestImage(
  caseId: string,
  documentId: string,
  filePath: string
): Promise<IngestedPage[]> {
  const buffer = await readFileBuffer(filePath);
  const metadata = await sharp(buffer).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;

  // Convert to PNG for consistency
  const pngBuffer = await sharp(buffer).png().toBuffer();
  const imagePath = await savePageImage(caseId, documentId, 1, pngBuffer);

  return [{ pageNumber: 1, imagePath, width, height }];
}

async function ingestPdf(
  caseId: string,
  documentId: string,
  filePath: string
): Promise<IngestedPage[]> {
  // Dynamic import for pdfjs-dist
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = await readFileBuffer(filePath);
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages: IngestedPage[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 }); // 2x for better OCR quality

    // Use canvas to render
    const { createCanvas } = await import("canvas");
    const canvas = createCanvas(viewport.width, viewport.height);
    const context = canvas.getContext("2d");

    await page.render({
      canvasContext: context as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;

    const pngBuffer = canvas.toBuffer("image/png");
    const imagePath = await savePageImage(caseId, documentId, i, pngBuffer);

    pages.push({
      pageNumber: i,
      imagePath,
      width: Math.round(viewport.width),
      height: Math.round(viewport.height),
    });
  }

  return pages;
}
```

- [ ] **Step 5: Create src/services/extraction.ts**

```typescript
import { readFileBuffer } from "@/lib/storage";
import { getModelAdapter, callWithRetry } from "./model-adapter";
import { parseJsonResponse } from "./json-parser";
import { readFile } from "fs/promises";
import { join } from "path";
import type { PageExtractionResult } from "@/types";

const PROMPT_VERSION = "v1";

async function getPromptTemplate(name: string): Promise<string> {
  const promptPath = join(process.cwd(), "prompts", `${name}.txt`);
  return readFile(promptPath, "utf-8");
}

export async function extractFromPage(
  imagePath: string
): Promise<{ result: PageExtractionResult; tokensUsed: number; model: string }> {
  const adapter = getModelAdapter();
  const prompt = await getPromptTemplate("classify-and-extract");
  const imageBuffer = await readFileBuffer(imagePath);
  const imageBase64 = imageBuffer.toString("base64");

  const response = await callWithRetry(
    () => adapter.extractFromImage(imageBase64, prompt),
    "Return ONLY valid JSON. No markdown, no explanation.",
    3
  );

  const parsed = parseJsonResponse(response.text) as PageExtractionResult;

  return {
    result: parsed,
    tokensUsed: response.tokensUsed ?? 0,
    model: adapter.modelName,
  };
}

export function getExtractionPromptVersion(): string {
  return PROMPT_VERSION;
}
```

- [ ] **Step 6: Create src/services/normalization.ts**

```typescript
import { getModelAdapter, callWithRetry } from "./model-adapter";
import { parseJsonResponse } from "./json-parser";
import { readFile } from "fs/promises";
import { join } from "path";
import type { NormalizationResult } from "@/types";

async function getPromptTemplate(name: string): Promise<string> {
  const promptPath = join(process.cwd(), "prompts", `${name}.txt`);
  return readFile(promptPath, "utf-8");
}

export interface FactForNormalization {
  document_id: string;
  document_type: string;
  page_number: number;
  field_name: string;
  field_value: string;
  confidence: number;
}

export async function normalizeEntities(
  facts: FactForNormalization[]
): Promise<{ result: NormalizationResult; tokensUsed: number }> {
  const adapter = getModelAdapter();
  const promptTemplate = await getPromptTemplate("normalize-entities");

  const prompt = `${promptTemplate}\n\nHere are the extracted facts to normalize:\n\n${JSON.stringify(facts, null, 2)}`;

  const response = await callWithRetry(
    () => adapter.analyze(prompt),
    "Return ONLY valid JSON.",
    3
  );

  const parsed = parseJsonResponse(response.text) as NormalizationResult;

  return {
    result: parsed,
    tokensUsed: response.tokensUsed ?? 0,
  };
}
```

- [ ] **Step 7: Create src/services/consistency-analysis.ts**

```typescript
import { getModelAdapter, callWithRetry } from "./model-adapter";
import { parseJsonResponse } from "./json-parser";
import { readFile } from "fs/promises";
import { join } from "path";
import type { ConsistencyResult, NormalizedEntity } from "@/types";

async function getPromptTemplate(name: string): Promise<string> {
  const promptPath = join(process.cwd(), "prompts", `${name}.txt`);
  return readFile(promptPath, "utf-8");
}

export interface ConsistencyInput {
  applicantName: string;
  workflowName: string;
  claims: Array<{
    claim_type: string;
    description: string;
    date_from?: string;
    date_to?: string;
  }>;
  requirements: Array<{
    category: string;
    label: string;
    required: boolean;
    evidence_types: string[];
    date_coverage_months?: number;
  }>;
  entities: NormalizedEntity[];
  facts: Array<{
    document_id: string;
    document_type: string;
    document_name: string;
    page_number: number;
    field_name: string;
    field_value: string;
    confidence: number;
  }>;
}

export async function analyzeConsistency(
  input: ConsistencyInput
): Promise<{ result: ConsistencyResult; tokensUsed: number }> {
  const adapter = getModelAdapter();
  const promptTemplate = await getPromptTemplate("analyze-consistency");

  const prompt = `${promptTemplate}

Case: ${input.applicantName}, Workflow: ${input.workflowName}

Applicant claims:
${JSON.stringify(input.claims, null, 2)}

Visa requirements:
${JSON.stringify(input.requirements, null, 2)}

Normalized entities:
${JSON.stringify(input.entities, null, 2)}

All extracted facts:
${JSON.stringify(input.facts, null, 2)}`;

  const response = await callWithRetry(
    () => adapter.analyze(prompt),
    "Return ONLY valid JSON.",
    3
  );

  const parsed = parseJsonResponse(response.text) as ConsistencyResult;

  return {
    result: parsed,
    tokensUsed: response.tokensUsed ?? 0,
  };
}
```

- [ ] **Step 8: Create src/worker/analysis-worker.ts**

```typescript
import { Worker, Job } from "bullmq";
import { getRedisConnection, ANALYSIS_QUEUE_NAME, type AnalysisJobData } from "@/lib/queue";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";
import { ingestDocument } from "@/services/document-ingestion";
import { extractFromPage, getExtractionPromptVersion } from "@/services/extraction";
import { normalizeEntities, type FactForNormalization } from "@/services/normalization";
import { analyzeConsistency, type ConsistencyInput } from "@/services/consistency-analysis";

async function processAnalysis(job: Job<AnalysisJobData>) {
  const { caseId, runId } = job.data;

  // Mark run as running
  await db.analysisRun.update({
    where: { id: runId },
    data: { status: "running", startedAt: new Date() },
  });

  await logAuditEvent(caseId, "analysis_start", { runId });

  const caseData = await db.case.findUniqueOrThrow({
    where: { id: caseId },
    include: {
      template: { include: { requirements: true } },
      claims: true,
      documents: true,
    },
  });

  let totalTokens = 0;
  let documentsProcessed = 0;

  // Stage 1 & 2: Ingest and extract each document
  for (const doc of caseData.documents) {
    if (doc.status === "extracted") {
      documentsProcessed++;
      continue; // Already processed
    }

    await db.document.update({
      where: { id: doc.id },
      data: { status: "processing" },
    });

    try {
      // Stage 1: Ingest
      const pages = await ingestDocument(caseId, doc.id, doc.filePath, doc.mimeType);

      // Save pages to DB
      for (const page of pages) {
        await db.documentPage.create({
          data: {
            documentId: doc.id,
            pageNumber: page.pageNumber,
            imagePath: page.imagePath,
            width: page.width,
            height: page.height,
          },
        });
      }

      await db.document.update({
        where: { id: doc.id },
        data: { pageCount: pages.length },
      });

      // Stage 2: Extract from each page
      let docType: string | null = null;
      let docTypeConfidence: number | null = null;

      for (const page of pages) {
        const { result, tokensUsed, model } = await extractFromPage(page.imagePath);
        totalTokens += tokensUsed;

        // Update page with raw text
        await db.documentPage.update({
          where: {
            id: (await db.documentPage.findFirst({
              where: { documentId: doc.id, pageNumber: page.pageNumber },
            }))!.id,
          },
          data: { rawText: result.raw_text },
        });

        // Set doc type from first page (highest confidence)
        if (!docType || (result.classification_confidence > (docTypeConfidence ?? 0))) {
          docType = result.doc_type;
          docTypeConfidence = result.classification_confidence;
        }

        // Save extracted facts
        for (const field of result.fields) {
          const pageRecord = await db.documentPage.findFirst({
            where: { documentId: doc.id, pageNumber: page.pageNumber },
          });

          await db.extractedFact.create({
            data: {
              documentId: doc.id,
              pageId: pageRecord?.id,
              entityType: mapFieldToEntityType(field.name),
              fieldName: field.name,
              fieldValue: field.value,
              confidence: field.confidence,
              rawSourceText: result.raw_text.slice(0, 500),
              gemmaModel: model,
              extractionPromptVersion: getExtractionPromptVersion(),
            },
          });
        }
      }

      await db.document.update({
        where: { id: doc.id },
        data: {
          status: "extracted",
          docType: docType as any ?? "other",
          classificationConfidence: docTypeConfidence,
        },
      });

      documentsProcessed++;
    } catch (error) {
      await db.document.update({
        where: { id: doc.id },
        data: { status: "failed" },
      });
      console.error(`Failed to process document ${doc.id}:`, error);
    }
  }

  // Stage 3: Normalize entities
  const allFacts = await db.extractedFact.findMany({
    where: { document: { caseId } },
    include: { document: true },
  });

  const factsForNormalization: FactForNormalization[] = allFacts.map((f) => ({
    document_id: f.documentId,
    document_type: f.document.docType ?? "other",
    page_number: 1,
    field_name: f.fieldName,
    field_value: f.fieldValue,
    confidence: f.confidence,
  }));

  const { result: normResult, tokensUsed: normTokens } = await normalizeEntities(factsForNormalization);
  totalTokens += normTokens;

  // Clear old entities for this case
  await db.entity.deleteMany({ where: { caseId } });

  // Save normalized entities
  for (const entity of normResult.entities) {
    await db.entity.create({
      data: {
        caseId,
        entityType: entity.type as any,
        canonicalValue: entity.canonical,
        variants: entity.variants,
        firstSeenDocId: entity.sources[0]?.doc_id,
        lastSeenDocId: entity.sources[entity.sources.length - 1]?.doc_id,
        dateFrom: entity.date_from ? new Date(entity.date_from) : null,
        dateTo: entity.date_to ? new Date(entity.date_to) : null,
      },
    });
  }

  // Stage 4: Consistency analysis
  const documents = await db.document.findMany({ where: { caseId } });

  const consistencyInput: ConsistencyInput = {
    applicantName: caseData.applicantName,
    workflowName: caseData.template.name,
    claims: caseData.claims.map((c) => ({
      claim_type: c.claimType,
      description: c.description,
      date_from: c.dateFrom?.toISOString().split("T")[0],
      date_to: c.dateTo?.toISOString().split("T")[0],
    })),
    requirements: caseData.template.requirements.map((r) => ({
      category: r.category,
      label: r.label,
      required: r.required,
      evidence_types: r.evidenceTypes,
      date_coverage_months: r.dateCoverageMonths ?? undefined,
    })),
    entities: normResult.entities,
    facts: allFacts.map((f) => ({
      document_id: f.documentId,
      document_type: f.document.docType ?? "other",
      document_name: f.document.filename,
      page_number: 1,
      field_name: f.fieldName,
      field_value: f.fieldValue,
      confidence: f.confidence,
    })),
  };

  const { result: consistencyResult, tokensUsed: analysisTokens } = await analyzeConsistency(consistencyInput);
  totalTokens += analysisTokens;

  // Clear old findings and follow-ups for this case
  await db.followUpRequest.deleteMany({ where: { caseId } });
  await db.finding.deleteMany({ where: { caseId } });

  // Save findings
  for (const finding of consistencyResult.findings) {
    const created = await db.finding.create({
      data: {
        caseId,
        severity: finding.severity as any,
        findingType: finding.type as any,
        title: finding.title,
        description: finding.description,
        reasoning: finding.reasoning,
        sourceFacts: finding.sources.map((s) => `${s.doc_id}:${s.page ?? 1}`),
        confidence: finding.confidence,
      },
    });

    // Link follow-ups to findings where relevant
    const relatedFollowUp = consistencyResult.follow_ups.find(
      (fu) => fu.description.toLowerCase().includes(finding.title.toLowerCase().split(" ").slice(0, 3).join(" "))
    );
    if (relatedFollowUp) {
      await db.followUpRequest.create({
        data: {
          caseId,
          findingId: created.id,
          requestType: relatedFollowUp.type,
          description: relatedFollowUp.description,
          suggestedDocTypes: relatedFollowUp.suggested_doc_types ?? [],
          priority: relatedFollowUp.priority as any,
        },
      });
    }
  }

  // Save remaining follow-ups not linked to findings
  for (const followUp of consistencyResult.follow_ups) {
    const alreadySaved = await db.followUpRequest.findFirst({
      where: { caseId, description: followUp.description },
    });
    if (!alreadySaved) {
      await db.followUpRequest.create({
        data: {
          caseId,
          requestType: followUp.type,
          description: followUp.description,
          suggestedDocTypes: followUp.suggested_doc_types ?? [],
          priority: followUp.priority as any,
        },
      });
    }
  }

  // Update case
  const findingCount = await db.finding.count({
    where: { caseId, severity: { in: ["critical", "warning"] } },
  });

  await db.case.update({
    where: { id: caseId },
    data: {
      status: "reviewed",
      completenessScore: consistencyResult.completeness_score,
      flagCount: findingCount,
    },
  });

  // Update run
  const totalFindings = await db.finding.count({ where: { caseId } });
  await db.analysisRun.update({
    where: { id: runId },
    data: {
      status: "completed",
      completedAt: new Date(),
      totalTokens,
      documentsProcessed,
      findingsGenerated: totalFindings,
    },
  });

  await logAuditEvent(caseId, "analysis_complete", {
    runId,
    documentsProcessed,
    findingsGenerated: totalFindings,
    totalTokens,
    completenessScore: consistencyResult.completeness_score,
  });
}

function mapFieldToEntityType(fieldName: string): "person" | "address" | "employer" | "education" | "income" | "document_meta" {
  if (["full_name", "date_of_birth", "gender", "nationality", "email", "phone"].includes(fieldName)) return "person";
  if (["address", "service_address", "property_address"].includes(fieldName)) return "address";
  if (["employer_name", "position", "start_date", "end_date"].includes(fieldName)) return "employer";
  if (["institution_name", "qualification", "field_of_study", "graduation_date"].includes(fieldName)) return "education";
  if (["gross_pay", "net_pay", "salary", "rent_amount", "amount_due"].includes(fieldName)) return "income";
  return "document_meta";
}

// Start worker
export function startAnalysisWorker() {
  const worker = new Worker<AnalysisJobData>(
    ANALYSIS_QUEUE_NAME,
    async (job) => {
      console.log(`Processing analysis job ${job.id} for case ${job.data.caseId}`);
      await processAnalysis(job);
      console.log(`Completed analysis job ${job.id}`);
    },
    {
      connection: getRedisConnection(),
      concurrency: 1,
    }
  );

  worker.on("failed", (job, err) => {
    console.error(`Analysis job ${job?.id} failed:`, err);
    if (job) {
      db.analysisRun.update({
        where: { id: job.data.runId },
        data: { status: "failed", error: err.message, completedAt: new Date() },
      }).catch(console.error);

      db.case.update({
        where: { id: job.data.caseId },
        data: { status: "draft" },
      }).catch(console.error);
    }
  });

  console.log("Analysis worker started");
  return worker;
}
```

- [ ] **Step 9: Verify compilation**

```bash
npx tsc --noEmit
```

Fix any type errors. Common fix: may need to adjust pdfjs-dist import path based on installed version.

- [ ] **Step 10: Commit**

```bash
git add src/services/ src/lib/ src/worker/
git commit -m "feat: document processing pipeline with 4-stage Gemma analysis"
```

---

## Task 6: Seed Data Script

**Files:**
- Create: `prisma/seed.ts`

- [ ] **Step 1: Create prisma/seed.ts**

```typescript
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // --- Workflow Templates ---

  const auTemplate = await prisma.workflowTemplate.create({
    data: {
      name: "AU Skilled Worker Visa (Subclass 189-style)",
      jurisdiction: "Australia",
      description: "Sample workflow inspired by Australian skilled independent visa requirements. For demonstration purposes only — not legal guidance.",
      version: 1,
      requirements: {
        create: [
          {
            category: "identity",
            label: "Identity verification (passport)",
            required: true,
            evidenceTypes: ["passport"],
            claimType: "identity",
            sortOrder: 1,
          },
          {
            category: "identity",
            label: "Photo identification (driver licence or national ID)",
            required: true,
            evidenceTypes: ["licence"],
            claimType: "identity",
            sortOrder: 2,
          },
          {
            category: "skills",
            label: "Skills assessment certificate",
            required: true,
            evidenceTypes: ["skills_assessment"],
            claimType: "other",
            sortOrder: 3,
          },
          {
            category: "employment",
            label: "Employment history (minimum 3 years)",
            required: true,
            evidenceTypes: ["employment_letter", "resume"],
            claimType: "employment_history",
            dateCoverageMonths: 36,
            sortOrder: 4,
          },
          {
            category: "employment",
            label: "Payslips covering employment claims",
            required: true,
            evidenceTypes: ["payslip"],
            claimType: "income",
            dateCoverageMonths: 36,
            sortOrder: 5,
          },
          {
            category: "language",
            label: "English language test results (IELTS/PTE)",
            required: true,
            evidenceTypes: ["language_test"],
            claimType: "language_proficiency",
            sortOrder: 6,
          },
          {
            category: "education",
            label: "Education certificates and transcripts",
            required: true,
            evidenceTypes: ["education_cert"],
            claimType: "education",
            sortOrder: 7,
          },
          {
            category: "residence",
            label: "Australian residence history",
            required: false,
            evidenceTypes: ["lease", "utility_bill", "bank_statement"],
            claimType: "address_history",
            sortOrder: 8,
          },
          {
            category: "health",
            label: "Health insurance evidence",
            required: false,
            evidenceTypes: ["health_insurance"],
            claimType: "other",
            sortOrder: 9,
          },
          {
            category: "character",
            label: "Police clearance certificates",
            required: false,
            evidenceTypes: ["police_clearance"],
            claimType: "other",
            sortOrder: 10,
          },
        ],
      },
    },
  });

  const usTemplate = await prisma.workflowTemplate.create({
    data: {
      name: "US Employment Visa (H-1B-style)",
      jurisdiction: "United States",
      description: "Sample workflow inspired by US H-1B specialty occupation visa requirements. For demonstration purposes only — not legal guidance.",
      version: 1,
      requirements: {
        create: [
          {
            category: "identity",
            label: "Valid passport",
            required: true,
            evidenceTypes: ["passport"],
            claimType: "identity",
            sortOrder: 1,
          },
          {
            category: "employment",
            label: "Job offer or employer petition letter",
            required: true,
            evidenceTypes: ["employment_letter"],
            claimType: "employment_history",
            sortOrder: 2,
          },
          {
            category: "education",
            label: "Bachelor's degree or equivalent",
            required: true,
            evidenceTypes: ["education_cert"],
            claimType: "education",
            sortOrder: 3,
          },
          {
            category: "employment",
            label: "Specialty occupation evidence",
            required: true,
            evidenceTypes: ["employment_letter", "resume"],
            claimType: "employment_history",
            sortOrder: 4,
          },
          {
            category: "employment",
            label: "Resume / CV",
            required: true,
            evidenceTypes: ["resume"],
            claimType: "employment_history",
            sortOrder: 5,
          },
          {
            category: "employment",
            label: "Employment verification letters",
            required: true,
            evidenceTypes: ["employment_letter"],
            claimType: "employment_history",
            sortOrder: 6,
          },
          {
            category: "income",
            label: "Pay stubs / W-2 forms",
            required: true,
            evidenceTypes: ["payslip", "tax_return"],
            claimType: "income",
            sortOrder: 7,
          },
          {
            category: "employment",
            label: "Prevailing wage determination",
            required: true,
            evidenceTypes: ["employment_letter", "other"],
            claimType: "income",
            sortOrder: 8,
          },
          {
            category: "professional",
            label: "Professional licenses or certifications",
            required: false,
            evidenceTypes: ["skills_assessment", "other"],
            claimType: "other",
            sortOrder: 9,
          },
          {
            category: "income",
            label: "Tax returns (2 years)",
            required: false,
            evidenceTypes: ["tax_return"],
            claimType: "income",
            dateCoverageMonths: 24,
            sortOrder: 10,
          },
        ],
      },
    },
  });

  // --- Demo Case A: Priya Sharma (AU) ---

  const caseA = await prisma.case.create({
    data: {
      templateId: auTemplate.id,
      applicantName: "Priya Ananya Sharma",
      applicantDob: new Date("1992-03-15"),
      applicantEmail: "priya.sharma@email.com",
      applicantPhone: "+61 412 345 678",
      status: "reviewed",
      completenessScore: 0.68,
      flagCount: 3,
      officerNotes: null,
      disposition: null,
    },
  });

  // Claims for Case A
  await prisma.applicantClaim.createMany({
    data: [
      { caseId: caseA.id, claimType: "identity", description: "Australian citizen, born in India" },
      { caseId: caseA.id, claimType: "employment_history", description: "3+ years skilled employment in IT", dateFrom: new Date("2017-06-01"), dateTo: new Date("2024-01-01") },
      { caseId: caseA.id, claimType: "education", description: "Bachelor of Computer Science, University of Melbourne", dateFrom: new Date("2010-03-01"), dateTo: new Date("2013-12-15") },
      { caseId: caseA.id, claimType: "address_history", description: "Melbourne VIC since January 2020", dateFrom: new Date("2020-01-15") },
    ],
  });

  // Documents for Case A
  const docPassport = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "passport_sharma.pdf", mimeType: "application/pdf",
      filePath: "seeded/passport_sharma.pdf", fileSize: 245000, pageCount: 1,
      docType: "passport", classificationConfidence: 0.96, status: "extracted",
    },
  });
  const docLicence = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "drivers_licence_sharma.jpg", mimeType: "image/jpeg",
      filePath: "seeded/drivers_licence_sharma.jpg", fileSize: 180000, pageCount: 1,
      docType: "licence", classificationConfidence: 0.94, status: "extracted",
    },
  });
  const docPayslip1 = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "payslip_techcorp_nov2019.pdf", mimeType: "application/pdf",
      filePath: "seeded/payslip_techcorp_nov2019.pdf", fileSize: 120000, pageCount: 1,
      docType: "payslip", classificationConfidence: 0.91, status: "extracted",
    },
  });
  const docPayslip2 = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "payslip_techcorp_mar2021.pdf", mimeType: "application/pdf",
      filePath: "seeded/payslip_techcorp_mar2021.pdf", fileSize: 118000, pageCount: 1,
      docType: "payslip", classificationConfidence: 0.90, status: "extracted",
    },
  });
  const docDegree = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "degree_unimelb.pdf", mimeType: "application/pdf",
      filePath: "seeded/degree_unimelb.pdf", fileSize: 340000, pageCount: 1,
      docType: "education_cert", classificationConfidence: 0.97, status: "extracted",
    },
  });
  const docEmployment = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "employment_letter_techcorp.pdf", mimeType: "application/pdf",
      filePath: "seeded/employment_letter_techcorp.pdf", fileSize: 95000, pageCount: 1,
      docType: "employment_letter", classificationConfidence: 0.93, status: "extracted",
    },
  });

  // Extracted facts for Case A (precomputed)
  const factsA = [
    // Passport
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "Priya Ananya Sharma", confidence: 0.98 },
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1992-03-15", confidence: 0.97 },
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "nationality", fieldValue: "Australian", confidence: 0.99 },
    { documentId: docPassport.id, entityType: "document_meta" as const, fieldName: "passport_number", fieldValue: "PA1234567", confidence: 0.99 },
    { documentId: docPassport.id, entityType: "document_meta" as const, fieldName: "expiry_date", fieldValue: "2031-06-22", confidence: 0.95 },
    // Licence
    { documentId: docLicence.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "Priya A Sharma", confidence: 0.95 },
    { documentId: docLicence.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1992-03-15", confidence: 0.96 },
    { documentId: docLicence.id, entityType: "address" as const, fieldName: "address", fieldValue: "42 Smith Street, Melbourne VIC 3000", confidence: 0.92 },
    // Payslip 1
    { documentId: docPayslip1.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.94 },
    { documentId: docPayslip1.id, entityType: "person" as const, fieldName: "employee_name", fieldValue: "Priya Sharma", confidence: 0.93 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "8500.00", confidence: 0.91 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2019-11-01", confidence: 0.90 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2019-11-30", confidence: 0.90 },
    // Payslip 2
    { documentId: docPayslip2.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.94 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "9200.00", confidence: 0.91 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2021-03-01", confidence: 0.90 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2021-03-31", confidence: 0.90 },
    // Degree
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "institution_name", fieldValue: "University of Melbourne", confidence: 0.97 },
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "qualification", fieldValue: "Bachelor of Computer Science", confidence: 0.96 },
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "graduation_date", fieldValue: "2013-12-15", confidence: 0.95 },
    { documentId: docDegree.id, entityType: "person" as const, fieldName: "student_name", fieldValue: "Priya Ananya Sharma", confidence: 0.97 },
    // Employment letter
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.95 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Senior Software Engineer", confidence: 0.94 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2019-11-01", confidence: 0.92 },
    { documentId: docEmployment.id, entityType: "address" as const, fieldName: "address", fieldValue: "15 Queen Road, Sydney NSW 2000", confidence: 0.88 },
    // Previous employer mentioned in letter
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_employer", fieldValue: "DataSoft Solutions Pty Ltd", confidence: 0.85 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_start_date", fieldValue: "2017-06-01", confidence: 0.83 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_end_date", fieldValue: "2019-02-28", confidence: 0.83 },
  ];

  for (const fact of factsA) {
    await prisma.extractedFact.create({
      data: {
        ...fact,
        gemmaModel: "mock-gemma4-e4b",
        extractionPromptVersion: "v1",
      },
    });
  }

  // Entities for Case A
  await prisma.entity.createMany({
    data: [
      { caseId: caseA.id, entityType: "person", canonicalValue: "Priya Ananya Sharma", variants: ["Priya Sharma", "Priya A Sharma", "P. A. Sharma"] },
      { caseId: caseA.id, entityType: "address", canonicalValue: "42 Smith Street, Melbourne VIC 3000", variants: ["42 Smith St, Melbourne VIC 3000"], dateFrom: new Date("2020-01-15") },
      { caseId: caseA.id, entityType: "address", canonicalValue: "15 Queen Road, Sydney NSW 2000", variants: ["15 Queen Rd, Sydney NSW 2000"], dateFrom: new Date("2017-06-01"), dateTo: new Date("2019-12-31") },
      { caseId: caseA.id, entityType: "employer", canonicalValue: "TechCorp Australia Pty Ltd", variants: ["TechCorp Australia"], dateFrom: new Date("2019-11-01") },
      { caseId: caseA.id, entityType: "employer", canonicalValue: "DataSoft Solutions Pty Ltd", variants: ["DataSoft Solutions"], dateFrom: new Date("2017-06-01"), dateTo: new Date("2019-02-28") },
      { caseId: caseA.id, entityType: "education", canonicalValue: "Bachelor of Computer Science — University of Melbourne", variants: ["B.CompSci, University of Melbourne"], dateFrom: new Date("2010-03-01"), dateTo: new Date("2013-12-15") },
    ],
  });

  // Findings for Case A
  const findingA1 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "critical", findingType: "contradiction",
      title: "Address mismatch between driver licence and employment letter",
      description: "The address on the driver licence (42 Smith Street, Melbourne VIC 3000) does not match the address on the employment letter (15 Queen Road, Sydney NSW 2000).",
      reasoning: "Driver licence (page 1) shows address as '42 Smith Street, Melbourne VIC 3000'. Employment letter (page 1) shows employee address as '15 Queen Road, Sydney NSW 2000' for the period starting June 2017. These are different cities. The licence was issued after the employment letter period, suggesting a possible move, but no rental agreement or utility bill confirms Sydney residence during 2017-2019.",
      sourceFacts: [`${docLicence.id}:1`, `${docEmployment.id}:1`],
      confidence: 0.92,
    },
  });

  const findingA2 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "gap",
      title: "Employment gap: March 2019 to October 2019",
      description: "There is an 8-month gap between employment at DataSoft Solutions (ended February 2019) and TechCorp Australia (started November 2019).",
      reasoning: "Employment letter states DataSoft Solutions employment ended February 2019. TechCorp payslip begins November 2019. No evidence covers March 2019 to October 2019.",
      sourceFacts: [`${docEmployment.id}:1`, `${docPayslip1.id}:1`],
      confidence: 0.88,
    },
  });

  const findingA3 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "unsupported",
      title: "Payslips cover only 18 of claimed 36 months",
      description: "The applicant claims 3+ years of skilled employment, but payslip evidence covers approximately 18 months.",
      reasoning: "Workflow requires 36 months of employment evidence. Payslips from TechCorp cover November 2019 onwards. Only 2 payslips provided (Nov 2019 and Mar 2021), leaving significant gaps in payslip coverage.",
      sourceFacts: [`${docPayslip1.id}:1`, `${docPayslip2.id}:1`],
      confidence: 0.85,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "missing",
      title: "No English language test results provided",
      description: "The AU Skilled Worker workflow requires English language test results. No such document has been uploaded.",
      reasoning: "Workflow requirement 'English language test results' is marked as required. No documents of type 'language_test' found in this case.",
      sourceFacts: [],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "info", findingType: "ambiguous",
      title: "Name appears in multiple formats across documents",
      description: "The applicant's name appears as 'Priya Ananya Sharma', 'Priya Sharma', and 'Priya A Sharma' across documents. These likely refer to the same person.",
      reasoning: "Passport: 'Priya Ananya Sharma'. Payslip: 'Priya Sharma'. Licence: 'Priya A Sharma'. All share surname 'Sharma' and first name 'Priya'. Variations are common abbreviations.",
      sourceFacts: [`${docPassport.id}:1`, `${docPayslip1.id}:1`, `${docLicence.id}:1`],
      confidence: 0.95,
    },
  });

  // Follow-ups for Case A
  await prisma.followUpRequest.createMany({
    data: [
      { caseId: caseA.id, findingId: findingA2.id, requestType: "document", description: "Please provide evidence covering the employment period March 2019 to October 2019 (employment letter, payslips, or statutory declaration).", suggestedDocTypes: ["employment_letter", "payslip"], priority: "high" },
      { caseId: caseA.id, requestType: "document", description: "Please provide English language test results (IELTS, PTE Academic, or equivalent).", suggestedDocTypes: ["language_test"], priority: "high" },
      { caseId: caseA.id, findingId: findingA1.id, requestType: "document", description: "Please provide rental agreement or utility bills confirming Sydney residence during 2017-2019.", suggestedDocTypes: ["lease", "utility_bill"], priority: "medium" },
      { caseId: caseA.id, findingId: findingA3.id, requestType: "document", description: "Please provide additional payslips covering the full employment claim period.", suggestedDocTypes: ["payslip"], priority: "medium" },
    ],
  });

  // Analysis run for Case A
  await prisma.analysisRun.create({
    data: {
      caseId: caseA.id, status: "completed", gemmaModel: "mock-gemma4-e4b",
      totalTokens: 4850, documentsProcessed: 6, findingsGenerated: 5,
      startedAt: new Date(Date.now() - 120000), completedAt: new Date(Date.now() - 60000),
    },
  });

  // Audit events for Case A
  await prisma.auditEvent.createMany({
    data: [
      { caseId: caseA.id, eventType: "upload", details: { filename: "passport_sharma.pdf", docType: "passport" }, createdAt: new Date(Date.now() - 300000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "drivers_licence_sharma.jpg", docType: "licence" }, createdAt: new Date(Date.now() - 290000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "payslip_techcorp_nov2019.pdf", docType: "payslip" }, createdAt: new Date(Date.now() - 280000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "payslip_techcorp_mar2021.pdf", docType: "payslip" }, createdAt: new Date(Date.now() - 270000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "degree_unimelb.pdf", docType: "education_cert" }, createdAt: new Date(Date.now() - 260000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "employment_letter_techcorp.pdf", docType: "employment_letter" }, createdAt: new Date(Date.now() - 250000) },
      { caseId: caseA.id, eventType: "analysis_start", details: { documentsCount: 6 }, createdAt: new Date(Date.now() - 120000) },
      { caseId: caseA.id, eventType: "analysis_complete", details: { findingsCount: 5, completenessScore: 0.68 }, createdAt: new Date(Date.now() - 60000) },
    ],
  });

  // --- Demo Case B: James Chen (US) ---

  const caseB = await prisma.case.create({
    data: {
      templateId: usTemplate.id,
      applicantName: "James Wei Chen",
      applicantDob: new Date("1988-07-22"),
      applicantEmail: "james.chen@email.com",
      applicantPhone: "+1 415 555 0198",
      status: "reviewed",
      completenessScore: 0.54,
      flagCount: 4,
    },
  });

  await prisma.applicantClaim.createMany({
    data: [
      { caseId: caseB.id, claimType: "identity", description: "Chinese citizen applying for H-1B" },
      { caseId: caseB.id, claimType: "employment_history", description: "10 years of software engineering experience", dateFrom: new Date("2014-01-01"), dateTo: new Date("2024-01-01") },
      { caseId: caseB.id, claimType: "education", description: "Bachelor of Marketing, Shanghai University", dateFrom: new Date("2006-09-01"), dateTo: new Date("2010-06-30") },
      { caseId: caseB.id, claimType: "income", description: "Current salary $145,000/year" },
    ],
  });

  const docPassportB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "passport_chen.pdf", mimeType: "application/pdf",
      filePath: "seeded/passport_chen.pdf", fileSize: 230000, pageCount: 1,
      docType: "passport", classificationConfidence: 0.95, status: "extracted",
    },
  });
  const docResumeB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "resume_chen.pdf", mimeType: "application/pdf",
      filePath: "seeded/resume_chen.pdf", fileSize: 95000, pageCount: 2,
      docType: "resume", classificationConfidence: 0.92, status: "extracted",
    },
  });
  const docDegreeB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "degree_shanghai_uni.pdf", mimeType: "application/pdf",
      filePath: "seeded/degree_shanghai_uni.pdf", fileSize: 280000, pageCount: 1,
      docType: "education_cert", classificationConfidence: 0.94, status: "extracted",
    },
  });
  const docEmploymentB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "employment_letter_globaltech.pdf", mimeType: "application/pdf",
      filePath: "seeded/employment_letter_globaltech.pdf", fileSize: 88000, pageCount: 1,
      docType: "employment_letter", classificationConfidence: 0.91, status: "extracted",
    },
  });
  const docPaystubB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "paystubs_globaltech_q4_2023.pdf", mimeType: "application/pdf",
      filePath: "seeded/paystubs_globaltech_q4_2023.pdf", fileSize: 145000, pageCount: 3,
      docType: "payslip", classificationConfidence: 0.89, status: "extracted",
    },
  });

  // Key extracted facts for Case B
  const factsB = [
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "James Wei Chen", confidence: 0.97 },
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1988-07-22", confidence: 0.98 },
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "nationality", fieldValue: "Chinese", confidence: 0.99 },
    { documentId: docPassportB.id, entityType: "document_meta" as const, fieldName: "expiry_date", fieldValue: "2028-11-15", confidence: 0.96 },
    { documentId: docResumeB.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "James Chen", confidence: 0.95 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "GlobalTech Inc", confidence: 0.93 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Senior Software Engineer", confidence: 0.92 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2014-03-01", confidence: 0.88 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "end_date", fieldValue: "present", confidence: 0.85 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "institution_name", fieldValue: "Shanghai University", confidence: 0.96 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "qualification", fieldValue: "Bachelor of Marketing", confidence: 0.95 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "graduation_date", fieldValue: "2010-06-30", confidence: 0.94 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "GlobalTech Inc.", confidence: 0.94 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Software Engineer", confidence: 0.93 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2018-06-15", confidence: 0.91 },
    { documentId: docEmploymentB.id, entityType: "income" as const, fieldName: "salary", fieldValue: "145000", confidence: 0.92 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "12083.33", confidence: 0.90 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2023-10-01", confidence: 0.89 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2023-12-31", confidence: 0.89 },
  ];

  for (const fact of factsB) {
    await prisma.extractedFact.create({
      data: { ...fact, gemmaModel: "mock-gemma4-e4b", extractionPromptVersion: "v1" },
    });
  }

  // Entities for Case B
  await prisma.entity.createMany({
    data: [
      { caseId: caseB.id, entityType: "person", canonicalValue: "James Wei Chen", variants: ["James Chen", "CHEN, JAMES WEI"] },
      { caseId: caseB.id, entityType: "employer", canonicalValue: "GlobalTech Inc.", variants: ["GlobalTech Inc", "GlobalTech"], dateFrom: new Date("2018-06-15") },
      { caseId: caseB.id, entityType: "education", canonicalValue: "Bachelor of Marketing — Shanghai University", variants: ["B.Marketing, Shanghai University"], dateFrom: new Date("2006-09-01"), dateTo: new Date("2010-06-30") },
    ],
  });

  // Findings for Case B
  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "critical", findingType: "unsupported",
      title: "Resume claims 10 years experience but employment letter shows 6 years",
      description: "Resume states employment at GlobalTech since March 2014, but the employment verification letter states start date of June 2018 — a 4-year discrepancy.",
      reasoning: "Resume (page 1) lists GlobalTech start date as March 2014. Employment letter (page 1) states 'Date of Joining: June 15, 2018'. This is a 4-year discrepancy. Resume claims ~10 years total experience, but verifiable employment letter only confirms ~6 years.",
      sourceFacts: [`${docResumeB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.94,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "critical", findingType: "contradiction",
      title: "Degree field 'Marketing' does not match job role 'Software Engineer'",
      description: "The applicant's degree is in Marketing, but the H-1B petition is for a Software Engineer specialty occupation role. The degree may not directly qualify for the specialty occupation requirement.",
      reasoning: "Degree certificate (page 1): 'Bachelor of Marketing'. Employment letter (page 1): position 'Software Engineer'. H-1B requires the role to be a specialty occupation typically needing a degree in a related field. Marketing degree does not directly relate to Software Engineering.",
      sourceFacts: [`${docDegreeB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.91,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "warning", findingType: "missing",
      title: "No prevailing wage determination documentation",
      description: "The US Employment Visa workflow requires prevailing wage determination. No such document has been provided.",
      reasoning: "Workflow requirement 'Prevailing wage determination' is marked as required. No relevant documents found.",
      sourceFacts: [],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "info", findingType: "ambiguous",
      title: "Passport valid through 2028",
      description: "Passport expiry date is November 2028. No issue with document validity.",
      reasoning: "Passport (page 1) shows expiry date 2028-11-15. This is valid for the visa application period.",
      sourceFacts: [`${docPassportB.id}:1`],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "info", findingType: "ambiguous",
      title: "Pay stubs consistent with claimed salary",
      description: "Q4 2023 pay stubs show monthly gross of $12,083.33, consistent with annual salary of $145,000.",
      reasoning: "Employment letter states salary $145,000/year. Pay stub shows $12,083.33/month gross. $12,083.33 × 12 = $145,000. Amounts are consistent.",
      sourceFacts: [`${docPaystubB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.97,
    },
  });

  // Follow-ups for Case B
  await prisma.followUpRequest.createMany({
    data: [
      { caseId: caseB.id, requestType: "clarification", description: "Please clarify the discrepancy between the resume start date (March 2014) and the employment letter start date (June 2018) at GlobalTech. Were there prior roles at the same company or a different employer?", suggestedDocTypes: ["employment_letter"], priority: "high" },
      { caseId: caseB.id, requestType: "document", description: "Please provide evidence that a Marketing degree qualifies for the Software Engineer specialty occupation (e.g., professional certifications, relevant coursework, or credential evaluation).", suggestedDocTypes: ["skills_assessment", "education_cert"], priority: "high" },
      { caseId: caseB.id, requestType: "document", description: "Please provide prevailing wage determination documentation.", suggestedDocTypes: ["other"], priority: "high" },
    ],
  });

  // Analysis run for Case B
  await prisma.analysisRun.create({
    data: {
      caseId: caseB.id, status: "completed", gemmaModel: "mock-gemma4-e4b",
      totalTokens: 3920, documentsProcessed: 5, findingsGenerated: 5,
      startedAt: new Date(Date.now() - 90000), completedAt: new Date(Date.now() - 30000),
    },
  });

  // Audit events for Case B
  await prisma.auditEvent.createMany({
    data: [
      { caseId: caseB.id, eventType: "upload", details: { filename: "passport_chen.pdf" }, createdAt: new Date(Date.now() - 200000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "resume_chen.pdf" }, createdAt: new Date(Date.now() - 190000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "degree_shanghai_uni.pdf" }, createdAt: new Date(Date.now() - 180000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "employment_letter_globaltech.pdf" }, createdAt: new Date(Date.now() - 170000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "paystubs_globaltech_q4_2023.pdf" }, createdAt: new Date(Date.now() - 160000) },
      { caseId: caseB.id, eventType: "analysis_start", details: { documentsCount: 5 }, createdAt: new Date(Date.now() - 90000) },
      { caseId: caseB.id, eventType: "analysis_complete", details: { findingsCount: 5, completenessScore: 0.54 }, createdAt: new Date(Date.now() - 30000) },
    ],
  });

  console.log("Seed complete!");
  console.log(`  - ${2} workflow templates`);
  console.log(`  - ${2} demo cases (Priya Sharma AU, James Chen US)`);
  console.log(`  - ${11} documents with extracted facts`);
  console.log(`  - ${10} findings`);
  console.log(`  - ${7} follow-up requests`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 2: Run seed**

```bash
npx prisma db seed
```

Expected: "Seed complete!" with summary output.

- [ ] **Step 3: Commit**

```bash
git add prisma/seed.ts
git commit -m "feat: seed script with AU/US workflow templates and 2 demo cases"
```

---

## Task 7: UI Design System + App Shell

**Files:**
- Create: `src/app/globals.css` (replace), `src/components/ui/button.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/card.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/input.tsx`, `src/components/ui/label.tsx`, `src/components/ui/select.tsx`, `src/components/ui/tabs.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/table.tsx`, `src/components/ui/progress.tsx`, `src/components/ui/tooltip.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/separator.tsx`, `src/components/stamps/stamp-badge.tsx`, `src/components/layout/sidebar.tsx`, `src/components/layout/app-shell.tsx`, `src/app/layout.tsx` (replace), `tailwind.config.ts` (replace)

- [ ] **Step 1: Install shadcn/ui via CLI**

```bash
npx shadcn@latest init -d
```

Accept defaults (New York style, Slate base, CSS variables yes).

- [ ] **Step 2: Add shadcn components**

```bash
npx shadcn@latest add button badge card dialog input label select tabs textarea table progress tooltip sheet separator dropdown-menu
```

- [ ] **Step 3: Update globals.css with stamp styles**

Append to `src/app/globals.css` (after the existing shadcn/tailwind content):

```css
/* Evidence, Please — Stamp Badge Styles */
.stamp {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  font-weight: 800;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  border: 3px solid currentColor;
  border-radius: 4px;
  transform: rotate(-2deg);
  font-family: var(--font-mono, monospace);
}

.stamp-critical {
  color: hsl(0 72% 51%);
  border-color: hsl(0 72% 51%);
  background: hsl(0 72% 51% / 0.08);
}

.stamp-warning {
  color: hsl(38 92% 50%);
  border-color: hsl(38 92% 50%);
  background: hsl(38 92% 50% / 0.08);
}

.stamp-info {
  color: hsl(217 91% 60%);
  border-color: hsl(217 91% 60%);
  background: hsl(217 91% 60% / 0.08);
}

.stamp-consistent {
  color: hsl(142 71% 45%);
  border-color: hsl(142 71% 45%);
  background: hsl(142 71% 45% / 0.08);
}

.stamp-reviewed {
  color: hsl(262 83% 58%);
  border-color: hsl(262 83% 58%);
  background: hsl(262 83% 58% / 0.08);
}

.stamp-dismissed {
  color: hsl(215 16% 47%);
  border-color: hsl(215 16% 47%);
  background: hsl(215 16% 47% / 0.08);
  text-decoration: line-through;
}

.stamp-large {
  padding: 8px 20px;
  font-size: 16px;
  border-width: 4px;
  transform: rotate(-3deg);
}
```

- [ ] **Step 4: Create src/components/stamps/stamp-badge.tsx**

```tsx
import { cn } from "@/lib/utils";

type StampVariant = "critical" | "warning" | "info" | "consistent" | "reviewed" | "dismissed";

interface StampBadgeProps {
  variant: StampVariant;
  children: React.ReactNode;
  size?: "default" | "large";
  className?: string;
}

const variantLabels: Record<string, StampVariant> = {
  contradiction: "critical",
  gap: "warning",
  unsupported: "warning",
  missing: "warning",
  ambiguous: "info",
  critical: "critical",
  warning: "warning",
  info: "info",
  open: "critical",
  reviewed: "reviewed",
  dismissed: "dismissed",
};

export function StampBadge({ variant, children, size = "default", className }: StampBadgeProps) {
  return (
    <span
      className={cn(
        "stamp",
        `stamp-${variant}`,
        size === "large" && "stamp-large",
        className
      )}
    >
      {children}
    </span>
  );
}

export function severityToStamp(severity: string): StampVariant {
  return variantLabels[severity] ?? "info";
}

export function statusToStamp(status: string): StampVariant {
  return variantLabels[status] ?? "info";
}
```

- [ ] **Step 5: Create src/components/layout/sidebar.tsx**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { FileText, FolderOpen, Settings, Shield, ClipboardList } from "lucide-react";

const navigation = [
  { name: "Cases", href: "/cases", icon: FolderOpen },
  { name: "Workflows", href: "/workflows", icon: ClipboardList },
  { name: "Audit Log", href: "/audit", icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-56 flex-col border-r border-border bg-slate-950 text-slate-300">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-600 text-white font-black text-sm">
          E
        </div>
        <div>
          <div className="font-bold text-sm text-white leading-tight">Evidence, Please</div>
          <div className="text-[10px] text-slate-500 leading-tight">Document Review System</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-600 px-2 mb-2">
          Review
        </div>
        {navigation.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                isActive
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-800 px-4 py-3">
        <div className="text-[10px] text-slate-600">
          AI-assisted findings for human review.
          <br />
          Not a legal determination.
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 6: Create src/components/layout/app-shell.tsx**

```tsx
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
```

- [ ] **Step 7: Update src/app/layout.tsx**

Replace `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Evidence, Please — Visa Evidence Consistency Review",
  description: "AI-powered document consistency analysis for visa and immigration case review. Powered by Gemma 4.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
```

- [ ] **Step 8: Update src/app/page.tsx to redirect to /cases**

Replace `src/app/page.tsx`:

```tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/cases");
}
```

- [ ] **Step 9: Create placeholder cases page**

Create `src/app/cases/page.tsx`:

```tsx
export default function CasesPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Cases</h1>
      <p className="text-muted-foreground mt-1">Case dashboard coming next.</p>
    </div>
  );
}
```

- [ ] **Step 10: Verify dev server renders**

```bash
npm run dev
```

Open http://localhost:3000 — should see dark sidebar with "Evidence, Please" logo and "Cases" page. Verify sidebar links render.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: design system with shadcn/ui, stamp badges, sidebar, and app shell"
```

---

## Task 8: Case Dashboard + API Routes

**Files:**
- Create: `src/app/api/cases/route.ts`, `src/app/api/cases/[id]/route.ts`, `src/app/api/cases/[id]/analyze/route.ts`, `src/app/api/cases/[id]/documents/route.ts`, `src/app/api/workflows/route.ts`, `src/components/cases/case-table.tsx`, `src/components/cases/case-filters.tsx`, `src/components/cases/new-case-dialog.tsx`
- Modify: `src/app/cases/page.tsx`

- [ ] **Step 1: Create src/app/api/workflows/route.ts**

```typescript
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const templates = await db.workflowTemplate.findMany({
    include: { requirements: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(templates);
}
```

- [ ] **Step 2: Create src/app/api/cases/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCaseSchema } from "@/types";
import { logAuditEvent } from "@/lib/audit";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const status = searchParams.get("status");
  const templateId = searchParams.get("templateId");

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (templateId) where.templateId = templateId;

  const cases = await db.case.findMany({
    where,
    include: {
      template: { select: { name: true, jurisdiction: true } },
      _count: { select: { documents: true, findings: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(cases);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createCaseSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const newCase = await db.case.create({
    data: {
      templateId: parsed.data.templateId,
      applicantName: parsed.data.applicantName,
      applicantDob: parsed.data.applicantDob ? new Date(parsed.data.applicantDob) : null,
      applicantEmail: parsed.data.applicantEmail || null,
      applicantPhone: parsed.data.applicantPhone || null,
    },
    include: { template: { select: { name: true } } },
  });

  await logAuditEvent(newCase.id, "case_created", { templateName: newCase.template.name });

  return NextResponse.json(newCase, { status: 201 });
}
```

- [ ] **Step 3: Create src/app/api/cases/[id]/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: { include: { requirements: { orderBy: { sortOrder: "asc" } } } },
      claims: true,
      documents: { include: { pages: true }, orderBy: { uploadedAt: "desc" } },
      entities: true,
      findings: { orderBy: [{ severity: "asc" }, { confidence: "desc" }] },
      followUps: { orderBy: { priority: "asc" } },
      analysisRuns: { orderBy: { startedAt: "desc" }, take: 1 },
    },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  return NextResponse.json(caseData);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const updated = await db.case.update({
    where: { id },
    data: {
      officerNotes: body.officerNotes,
      disposition: body.disposition,
      status: body.status,
    },
  });

  return NextResponse.json(updated);
}
```

- [ ] **Step 4: Create src/app/api/cases/[id]/analyze/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { enqueueAnalysis } from "@/lib/queue";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: { documents: true },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  if (caseData.documents.length === 0) {
    return NextResponse.json({ error: "No documents uploaded" }, { status: 400 });
  }

  // Create analysis run
  const run = await db.analysisRun.create({
    data: { caseId: id, status: "queued" },
  });

  // Update case status
  await db.case.update({
    where: { id },
    data: { status: "analyzing" },
  });

  // Queue the job
  await enqueueAnalysis(id, run.id);

  return NextResponse.json({ runId: run.id, status: "queued" });
}
```

- [ ] **Step 5: Create src/app/api/cases/[id]/documents/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { saveFile } from "@/lib/storage";
import { logAuditEvent } from "@/lib/audit";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${Date.now()}-${file.name}`;
  const filePath = await saveFile(id, filename, buffer);

  const document = await db.document.create({
    data: {
      caseId: id,
      filename: file.name,
      mimeType: file.type,
      filePath,
      fileSize: buffer.length,
      status: "uploaded",
    },
  });

  await logAuditEvent(id, "upload", { documentId: document.id, filename: file.name });

  return NextResponse.json(document, { status: 201 });
}
```

- [ ] **Step 6: Create src/components/cases/new-case-dialog.tsx**

```tsx
"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

interface WorkflowTemplate {
  id: string;
  name: string;
  jurisdiction: string;
}

export function NewCaseDialog() {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      fetch("/api/workflows")
        .then((r) => r.json())
        .then(setTemplates);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId: form.get("templateId"),
        applicantName: form.get("applicantName"),
        applicantDob: form.get("applicantDob") || undefined,
        applicantEmail: form.get("applicantEmail") || undefined,
        applicantPhone: form.get("applicantPhone") || undefined,
      }),
    });

    if (res.ok) {
      const newCase = await res.json();
      setOpen(false);
      router.push(`/cases/${newCase.id}`);
      router.refresh();
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          New Case
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Case</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="templateId">Workflow Template</Label>
            <Select name="templateId" required>
              <SelectTrigger>
                <SelectValue placeholder="Select visa workflow..." />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} ({t.jurisdiction})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="applicantName">Applicant Name</Label>
            <Input name="applicantName" required placeholder="Full legal name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="applicantDob">Date of Birth</Label>
              <Input name="applicantDob" type="date" />
            </div>
            <div>
              <Label htmlFor="applicantPhone">Phone</Label>
              <Input name="applicantPhone" placeholder="+61 ..." />
            </div>
          </div>
          <div>
            <Label htmlFor="applicantEmail">Email</Label>
            <Input name="applicantEmail" type="email" placeholder="applicant@email.com" />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating..." : "Create Case"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 7: Create src/components/cases/case-table.tsx**

```tsx
"use client";

import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { StampBadge, severityToStamp } from "@/components/stamps/stamp-badge";
import { formatDate } from "@/lib/utils";

interface CaseRow {
  id: string;
  applicantName: string;
  status: string;
  completenessScore: number | null;
  flagCount: number;
  createdAt: string;
  updatedAt: string;
  template: { name: string; jurisdiction: string };
  _count: { documents: number; findings: number };
}

const statusColors: Record<string, string> = {
  draft: "bg-slate-500",
  analyzing: "bg-blue-500 animate-pulse",
  reviewed: "bg-green-600",
  closed: "bg-slate-700",
};

export function CaseTable({ cases }: { cases: CaseRow[] }) {
  if (cases.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">No cases yet</p>
        <p className="text-sm mt-1">Create a new case to get started.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Applicant</TableHead>
          <TableHead>Workflow</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Completeness</TableHead>
          <TableHead>Flags</TableHead>
          <TableHead>Docs</TableHead>
          <TableHead>Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cases.map((c) => (
          <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50">
            <TableCell>
              <Link href={`/cases/${c.id}`} className="font-medium hover:underline">
                {c.applicantName}
              </Link>
            </TableCell>
            <TableCell>
              <div className="text-sm">{c.template.name}</div>
              <div className="text-xs text-muted-foreground">{c.template.jurisdiction}</div>
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="capitalize">
                <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${statusColors[c.status] ?? "bg-slate-500"}`} />
                {c.status}
              </Badge>
            </TableCell>
            <TableCell>
              {c.completenessScore != null ? (
                <div className="flex items-center gap-2">
                  <Progress value={c.completenessScore * 100} className="h-2 w-20" />
                  <span className="text-xs text-muted-foreground">
                    {Math.round(c.completenessScore * 100)}%
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell>
              {c.flagCount > 0 ? (
                <StampBadge variant={c.flagCount >= 3 ? "critical" : "warning"}>
                  {c.flagCount}
                </StampBadge>
              ) : (
                <span className="text-xs text-muted-foreground">0</span>
              )}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {c._count.documents}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDate(c.updatedAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 8: Update src/app/cases/page.tsx**

```tsx
import { db } from "@/lib/db";
import { CaseTable } from "@/components/cases/case-table";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";

export default async function CasesPage() {
  const cases = await db.case.findMany({
    include: {
      template: { select: { name: true, jurisdiction: true } },
      _count: { select: { documents: true, findings: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Cases</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {cases.length} case{cases.length !== 1 ? "s" : ""} total
          </p>
        </div>
        <NewCaseDialog />
      </div>
      <CaseTable cases={JSON.parse(JSON.stringify(cases))} />
    </div>
  );
}
```

- [ ] **Step 9: Verify dashboard renders with seeded data**

```bash
npm run dev
```

Open http://localhost:3000/cases — should see data table with Priya Sharma and James Chen, status badges, completeness bars, flag stamps.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: case dashboard with data table, filters, and new case dialog"
```

---

## Task 9: Case Review Page (All 5 Tabs)

**Files:**
- Create: `src/app/cases/[id]/page.tsx`, `src/components/cases/case-tabs.tsx`, `src/components/cases/case-overview.tsx`, `src/components/cases/case-documents.tsx`, `src/components/cases/case-timeline.tsx`, `src/components/cases/case-findings.tsx`, `src/components/cases/case-followups.tsx`, `src/components/documents/upload-dropzone.tsx`, `src/components/documents/document-grid.tsx`, `src/components/findings/finding-card.tsx`, `src/components/findings/finding-detail.tsx`, `src/components/timeline/evidence-timeline.tsx`

This is the largest task. Each tab is a self-contained component.

- [ ] **Step 1: Create src/app/cases/[id]/page.tsx**

```tsx
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CaseTabs } from "@/components/cases/case-tabs";

export default async function CaseReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: { include: { requirements: { orderBy: { sortOrder: "asc" } } } },
      claims: true,
      documents: {
        include: { pages: true, extractedFacts: true },
        orderBy: { uploadedAt: "desc" },
      },
      entities: true,
      findings: { orderBy: [{ severity: "asc" }, { confidence: "desc" }] },
      followUps: { orderBy: { priority: "asc" } },
      analysisRuns: { orderBy: { startedAt: "desc" }, take: 1 },
    },
  });

  if (!caseData) notFound();

  // Serialize for client components
  const serialized = JSON.parse(JSON.stringify(caseData));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{caseData.applicantName}</h1>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
              caseData.status === "reviewed" ? "bg-green-900/30 text-green-400" :
              caseData.status === "analyzing" ? "bg-blue-900/30 text-blue-400 animate-pulse" :
              caseData.status === "closed" ? "bg-slate-800 text-slate-400" :
              "bg-slate-800 text-slate-300"
            }`}>
              {caseData.status}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {caseData.template.name} · {caseData.template.jurisdiction}
          </p>
        </div>
      </div>
      <CaseTabs caseData={serialized} />
    </div>
  );
}
```

- [ ] **Step 2: Create src/components/cases/case-tabs.tsx**

```tsx
"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CaseOverview } from "./case-overview";
import { CaseDocuments } from "./case-documents";
import { CaseTimeline } from "./case-timeline";
import { CaseFindings } from "./case-findings";
import { CaseFollowups } from "./case-followups";

export function CaseTabs({ caseData }: { caseData: any }) {
  const criticalCount = caseData.findings.filter((f: any) => f.severity === "critical").length;
  const warningCount = caseData.findings.filter((f: any) => f.severity === "warning").length;

  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="documents">
          Documents ({caseData.documents.length})
        </TabsTrigger>
        <TabsTrigger value="timeline">Timeline</TabsTrigger>
        <TabsTrigger value="findings">
          Findings
          {(criticalCount + warningCount) > 0 && (
            <span className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white font-bold">
              {criticalCount + warningCount}
            </span>
          )}
        </TabsTrigger>
        <TabsTrigger value="followups">
          Follow-ups ({caseData.followUps.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-4">
        <CaseOverview caseData={caseData} />
      </TabsContent>
      <TabsContent value="documents" className="mt-4">
        <CaseDocuments caseData={caseData} />
      </TabsContent>
      <TabsContent value="timeline" className="mt-4">
        <CaseTimeline caseData={caseData} />
      </TabsContent>
      <TabsContent value="findings" className="mt-4">
        <CaseFindings caseData={caseData} />
      </TabsContent>
      <TabsContent value="followups" className="mt-4">
        <CaseFollowups caseData={caseData} />
      </TabsContent>
    </Tabs>
  );
}
```

- [ ] **Step 3: Create src/components/cases/case-overview.tsx**

```tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StampBadge } from "@/components/stamps/stamp-badge";
import { CheckCircle, XCircle, AlertTriangle, MinusCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

export function CaseOverview({ caseData }: { caseData: any }) {
  const score = caseData.completenessScore ?? 0;

  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Applicant Profile */}
      <Card className="col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Applicant Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Name</span>
              <p className="font-medium">{caseData.applicantName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Date of Birth</span>
              <p className="font-medium">{caseData.applicantDob ? formatDate(caseData.applicantDob) : "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Email</span>
              <p className="font-medium">{caseData.applicantEmail ?? "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Phone</span>
              <p className="font-medium">{caseData.applicantPhone ?? "—"}</p>
            </div>
          </div>

          {caseData.claims.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium mb-2">Applicant Claims</p>
              <div className="space-y-2">
                {caseData.claims.map((claim: any) => (
                  <div key={claim.id} className="text-sm p-2 rounded bg-muted/50">
                    <span className="font-mono text-xs text-muted-foreground capitalize">{claim.claimType.replace("_", " ")}</span>
                    <p>{claim.description}</p>
                    {(claim.dateFrom || claim.dateTo) && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {claim.dateFrom ? formatDate(claim.dateFrom) : "?"} — {claim.dateTo ? formatDate(claim.dateTo) : "present"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Card */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Completeness</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-3xl font-bold">{Math.round(score * 100)}%</span>
            </div>
            <Progress value={score * 100} className="h-3" />
            <p className="text-xs text-muted-foreground mt-2">
              Evidence coverage across all requirements
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Documents</span>
              <span className="font-medium">{caseData.documents.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Findings</span>
              <span className="font-medium">{caseData.findings.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Follow-ups</span>
              <span className="font-medium">{caseData.followUps.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requirements Checklist */}
      <Card className="col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Requirements Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {caseData.template.requirements.map((req: any) => {
              const hasEvidence = caseData.documents.some((d: any) =>
                req.evidenceTypes.includes(d.docType)
              );
              const hasFinding = caseData.findings.some(
                (f: any) => f.requirementId === req.id ||
                  f.title.toLowerCase().includes(req.label.toLowerCase().split(" ")[0])
              );
              const isMissing = caseData.findings.some(
                (f: any) => f.findingType === "missing" &&
                  f.description.toLowerCase().includes(req.label.toLowerCase().split(" ")[0])
              );

              return (
                <div key={req.id} className="flex items-center gap-2 py-1.5 px-2 rounded text-sm">
                  {isMissing ? (
                    <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  ) : hasEvidence && !hasFinding ? (
                    <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                  ) : hasEvidence && hasFinding ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  ) : (
                    <MinusCircle className="h-4 w-4 text-slate-500 flex-shrink-0" />
                  )}
                  <span className={!req.required ? "text-muted-foreground" : ""}>
                    {req.label}
                  </span>
                  {!req.required && (
                    <span className="text-[10px] text-muted-foreground ml-auto">OPTIONAL</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Create src/components/documents/upload-dropzone.tsx**

```tsx
"use client";

import { useState, useCallback } from "react";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";

export function UploadDropzone({ caseId }: { caseId: string }) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const router = useRouter();

  const handleUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);

    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append("file", file);

      await fetch(`/api/cases/${caseId}/documents`, {
        method: "POST",
        body: form,
      });
    }

    setUploading(false);
    router.refresh();
  }, [caseId, router]);

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        dragOver ? "border-blue-500 bg-blue-500/5" : "border-border hover:border-muted-foreground/50"
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
    >
      <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
      <p className="text-sm font-medium">
        {uploading ? "Uploading..." : "Drop documents here or click to upload"}
      </p>
      <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG — passports, payslips, letters, certificates</p>
      <input
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png"
        className="absolute inset-0 opacity-0 cursor-pointer"
        style={{ position: "relative" }}
        onChange={(e) => handleUpload(e.target.files)}
        disabled={uploading}
      />
    </div>
  );
}
```

- [ ] **Step 5: Create src/components/documents/document-grid.tsx**

```tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Image, Loader2 } from "lucide-react";
import Link from "next/link";

const docTypeLabels: Record<string, string> = {
  passport: "Passport",
  licence: "Driver Licence",
  payslip: "Payslip",
  lease: "Lease Agreement",
  utility_bill: "Utility Bill",
  employment_letter: "Employment Letter",
  education_cert: "Education Certificate",
  resume: "Resume / CV",
  bank_statement: "Bank Statement",
  skills_assessment: "Skills Assessment",
  language_test: "Language Test",
  police_clearance: "Police Clearance",
  health_insurance: "Health Insurance",
  tax_return: "Tax Return",
  other: "Other Document",
};

export function DocumentGrid({ documents, caseId }: { documents: any[]; caseId: string }) {
  if (documents.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No documents uploaded yet. Drop files above to get started.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3">
      {documents.map((doc) => (
        <Link key={doc.id} href={`/cases/${caseId}/documents/${doc.id}`}>
          <Card className="hover:bg-muted/30 transition-colors cursor-pointer">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {doc.mimeType?.startsWith("image/") ? (
                    <Image className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.filename}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {doc.docType && (
                      <Badge variant="secondary" className="text-[10px]">
                        {docTypeLabels[doc.docType] ?? doc.docType}
                      </Badge>
                    )}
                    {doc.status === "processing" && (
                      <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
                    )}
                    {doc.status === "extracted" && (
                      <span className="text-[10px] text-green-500">Extracted</span>
                    )}
                    {doc.status === "failed" && (
                      <span className="text-[10px] text-red-500">Failed</span>
                    )}
                  </div>
                  {doc.classificationConfidence != null && (
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {Math.round(doc.classificationConfidence * 100)}% confidence
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Create src/components/cases/case-documents.tsx**

```tsx
"use client";

import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { DocumentGrid } from "@/components/documents/document-grid";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CaseDocuments({ caseData }: { caseData: any }) {
  const router = useRouter();
  const [analyzing, setAnalyzing] = useState(false);

  async function triggerAnalysis() {
    setAnalyzing(true);
    await fetch(`/api/cases/${caseData.id}/analyze`, { method: "POST" });
    router.refresh();
    // Poll for completion
    const interval = setInterval(async () => {
      const res = await fetch(`/api/cases/${caseData.id}`);
      const updated = await res.json();
      if (updated.status !== "analyzing") {
        clearInterval(interval);
        setAnalyzing(false);
        router.refresh();
      }
    }, 3000);
  }

  return (
    <div className="space-y-4">
      <UploadDropzone caseId={caseData.id} />

      {caseData.documents.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {caseData.documents.length} document{caseData.documents.length !== 1 ? "s" : ""} uploaded
          </p>
          <Button
            onClick={triggerAnalysis}
            disabled={analyzing || caseData.status === "analyzing"}
            size="sm"
          >
            <Play className="mr-1.5 h-4 w-4" />
            {analyzing || caseData.status === "analyzing" ? "Analyzing..." : "Run Analysis"}
          </Button>
        </div>
      )}

      <DocumentGrid documents={caseData.documents} caseId={caseData.id} />
    </div>
  );
}
```

- [ ] **Step 7: Create src/components/timeline/evidence-timeline.tsx**

```tsx
"use client";

interface TimelineEntry {
  label: string;
  category: "employment" | "address" | "education";
  dateFrom: string;
  dateTo: string | null;
  source: string;
  hasIssue: boolean;
}

const categoryColors = {
  employment: { bg: "bg-blue-500/20", border: "border-blue-500", text: "text-blue-400" },
  address: { bg: "bg-green-500/20", border: "border-green-500", text: "text-green-400" },
  education: { bg: "bg-purple-500/20", border: "border-purple-500", text: "text-purple-400" },
};

export function EvidenceTimeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No timeline data available. Run analysis to generate timelines.
      </p>
    );
  }

  // Find date range
  const allDates = entries.flatMap((e) => [
    new Date(e.dateFrom).getTime(),
    e.dateTo ? new Date(e.dateTo).getTime() : Date.now(),
  ]);
  const minDate = Math.min(...allDates);
  const maxDate = Math.max(...allDates);
  const range = maxDate - minDate || 1;

  // Group by category
  const categories = ["employment", "address", "education"] as const;

  return (
    <div className="space-y-6">
      {/* Year markers */}
      <div className="relative h-6">
        {Array.from(new Set(entries.flatMap((e) => {
          const start = new Date(e.dateFrom).getFullYear();
          const end = e.dateTo ? new Date(e.dateTo).getFullYear() : new Date().getFullYear();
          const years: number[] = [];
          for (let y = start; y <= end; y++) years.push(y);
          return years;
        }))).sort().map((year) => {
          const pos = ((new Date(year, 0, 1).getTime() - minDate) / range) * 100;
          return (
            <span
              key={year}
              className="absolute text-[10px] text-muted-foreground"
              style={{ left: `${Math.max(0, Math.min(95, pos))}%` }}
            >
              {year}
            </span>
          );
        })}
      </div>

      {categories.map((cat) => {
        const catEntries = entries.filter((e) => e.category === cat);
        if (catEntries.length === 0) return null;
        const colors = categoryColors[cat];

        return (
          <div key={cat}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-medium uppercase tracking-wider ${colors.text}`}>
                {cat}
              </span>
            </div>
            <div className="relative h-10 bg-muted/30 rounded">
              {catEntries.map((entry, i) => {
                const start = ((new Date(entry.dateFrom).getTime() - minDate) / range) * 100;
                const end = ((entry.dateTo ? new Date(entry.dateTo).getTime() : Date.now()) - minDate) / range * 100;
                const width = Math.max(end - start, 1);

                return (
                  <div
                    key={i}
                    className={`absolute top-1 bottom-1 rounded ${colors.bg} ${colors.border} border ${
                      entry.hasIssue ? "border-red-500 bg-red-500/10" : ""
                    }`}
                    style={{ left: `${start}%`, width: `${width}%` }}
                    title={`${entry.label}\n${entry.dateFrom} → ${entry.dateTo ?? "present"}\nSource: ${entry.source}`}
                  >
                    <span className="px-1.5 text-[10px] font-medium truncate block leading-8">
                      {entry.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Gap indicator */}
      {entries.some((e) => e.hasIssue) && (
        <div className="flex items-center gap-2 text-xs text-red-400">
          <span className="inline-block h-3 w-3 rounded border border-red-500 bg-red-500/10" />
          Red border indicates a flagged gap or discrepancy
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 8: Create src/components/cases/case-timeline.tsx**

```tsx
"use client";

import { EvidenceTimeline } from "@/components/timeline/evidence-timeline";

export function CaseTimeline({ caseData }: { caseData: any }) {
  // Build timeline entries from entities
  const entries = caseData.entities
    .filter((e: any) => e.dateFrom && ["employer", "address", "education"].includes(e.entityType))
    .map((entity: any) => {
      const category = entity.entityType === "employer" ? "employment" :
                       entity.entityType === "address" ? "address" : "education";

      // Check if there's a finding related to this entity
      const hasIssue = caseData.findings.some((f: any) =>
        f.title.toLowerCase().includes(entity.canonicalValue.toLowerCase().split(" ")[0].toLowerCase()) ||
        (f.findingType === "gap" && category === "employment")
      );

      return {
        label: entity.canonicalValue,
        category,
        dateFrom: entity.dateFrom,
        dateTo: entity.dateTo,
        source: entity.variants.join(", "),
        hasIssue,
      };
    });

  return (
    <div>
      <h3 className="text-base font-medium mb-4">Evidence Timeline</h3>
      <EvidenceTimeline entries={entries} />
    </div>
  );
}
```

- [ ] **Step 9: Create src/components/findings/finding-card.tsx**

```tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { StampBadge, severityToStamp } from "@/components/stamps/stamp-badge";
import { ChevronRight } from "lucide-react";

export function FindingCard({
  finding,
  onClick,
}: {
  finding: any;
  onClick: () => void;
}) {
  return (
    <Card
      className="cursor-pointer hover:bg-muted/30 transition-colors"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <StampBadge variant={severityToStamp(finding.severity)}>
                {finding.findingType.replace("_", " ")}
              </StampBadge>
              {finding.status !== "open" && (
                <StampBadge variant={finding.status === "reviewed" ? "reviewed" : "dismissed"}>
                  {finding.status}
                </StampBadge>
              )}
            </div>
            <h4 className="text-sm font-medium">{finding.title}</h4>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {finding.description}
            </p>
            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
              <span>Confidence: {Math.round(finding.confidence * 100)}%</span>
              <span>{finding.sourceFacts.length} source{finding.sourceFacts.length !== 1 ? "s" : ""}</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 10: Create src/components/findings/finding-detail.tsx**

```tsx
"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StampBadge, severityToStamp } from "@/components/stamps/stamp-badge";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function FindingDetail({
  finding,
  open,
  onClose,
}: {
  finding: any;
  open: boolean;
  onClose: () => void;
}) {
  const [comment, setComment] = useState(finding?.officerComment ?? "");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  if (!finding) return null;

  async function handleReview(status: "reviewed" | "dismissed") {
    setSaving(true);
    await fetch(`/api/findings/${finding.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, officerComment: comment }),
    });
    setSaving(false);
    router.refresh();
    onClose();
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-[500px] sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center gap-3 mb-1">
            <StampBadge variant={severityToStamp(finding.severity)} size="large">
              {finding.findingType.replace("_", " ")}
            </StampBadge>
          </div>
          <SheetTitle className="text-left">{finding.title}</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Description */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Description
            </h4>
            <p className="text-sm">{finding.description}</p>
          </div>

          {/* Reasoning */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Reasoning
            </h4>
            <p className="text-sm bg-muted/50 p-3 rounded-md font-mono text-xs leading-relaxed">
              {finding.reasoning}
            </p>
          </div>

          {/* Confidence */}
          <div className="flex items-center gap-4">
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Confidence
              </h4>
              <span className="text-2xl font-bold">{Math.round(finding.confidence * 100)}%</span>
            </div>
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Sources
              </h4>
              <span className="text-2xl font-bold">{finding.sourceFacts.length}</span>
            </div>
          </div>

          {/* Source References */}
          {finding.sourceFacts.length > 0 && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                Source Documents
              </h4>
              <div className="space-y-1">
                {finding.sourceFacts.map((ref: string, i: number) => (
                  <div key={i} className="text-xs font-mono bg-muted/30 px-2 py-1 rounded">
                    {ref}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Officer Actions */}
          <div className="border-t pt-4">
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Officer Review
            </h4>
            <Textarea
              placeholder="Add notes about this finding..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mb-3"
            />
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => handleReview("reviewed")}
                disabled={saving}
              >
                Mark Reviewed
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleReview("dismissed")}
                disabled={saving}
              >
                Dismiss
              </Button>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="text-[10px] text-muted-foreground bg-muted/30 p-2 rounded">
            AI-assisted finding for human review. Not a legal determination. All findings require officer verification.
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
```

- [ ] **Step 11: Create src/components/cases/case-findings.tsx**

```tsx
"use client";

import { useState } from "react";
import { FindingCard } from "@/components/findings/finding-card";
import { FindingDetail } from "@/components/findings/finding-detail";

export function CaseFindings({ caseData }: { caseData: any }) {
  const [selectedFinding, setSelectedFinding] = useState<any>(null);

  const critical = caseData.findings.filter((f: any) => f.severity === "critical");
  const warnings = caseData.findings.filter((f: any) => f.severity === "warning");
  const info = caseData.findings.filter((f: any) => f.severity === "info");

  if (caseData.findings.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No findings yet. Upload documents and run analysis to generate findings.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {critical.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-red-400 mb-2">
              Critical ({critical.length})
            </h3>
            <div className="space-y-2">
              {critical.map((f: any) => (
                <FindingCard key={f.id} finding={f} onClick={() => setSelectedFinding(f)} />
              ))}
            </div>
          </div>
        )}

        {warnings.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-amber-400 mb-2">
              Warnings ({warnings.length})
            </h3>
            <div className="space-y-2">
              {warnings.map((f: any) => (
                <FindingCard key={f.id} finding={f} onClick={() => setSelectedFinding(f)} />
              ))}
            </div>
          </div>
        )}

        {info.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-blue-400 mb-2">
              Information ({info.length})
            </h3>
            <div className="space-y-2">
              {info.map((f: any) => (
                <FindingCard key={f.id} finding={f} onClick={() => setSelectedFinding(f)} />
              ))}
            </div>
          </div>
        )}
      </div>

      <FindingDetail
        finding={selectedFinding}
        open={!!selectedFinding}
        onClose={() => setSelectedFinding(null)}
      />
    </>
  );
}
```

- [ ] **Step 12: Create src/components/cases/case-followups.tsx**

```tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileUp, MessageSquare } from "lucide-react";

const priorityColors: Record<string, string> = {
  high: "bg-red-900/30 text-red-400",
  medium: "bg-amber-900/30 text-amber-400",
  low: "bg-slate-800 text-slate-400",
};

export function CaseFollowups({ caseData }: { caseData: any }) {
  if (caseData.followUps.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No follow-up requests. Run analysis to generate suggested actions.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {caseData.followUps.map((fu: any) => (
        <Card key={fu.id}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              {fu.requestType === "document" ? (
                <FileUp className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
              ) : (
                <MessageSquare className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className={`text-[10px] ${priorityColors[fu.priority]}`}>
                    {fu.priority}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {fu.requestType}
                  </Badge>
                </div>
                <p className="text-sm">{fu.description}</p>
                {fu.suggestedDocTypes.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {fu.suggestedDocTypes.map((dt: string) => (
                      <span key={dt} className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono">
                        {dt}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

- [ ] **Step 13: Create findings API route**

Create `src/app/api/findings/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";
import { reviewFindingSchema } from "@/types";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = reviewFindingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const finding = await db.finding.update({
    where: { id },
    data: {
      status: parsed.data.status,
      officerComment: parsed.data.officerComment,
    },
  });

  await logAuditEvent(finding.caseId, "finding_reviewed", {
    findingId: id,
    status: parsed.data.status,
  });

  return NextResponse.json(finding);
}
```

- [ ] **Step 14: Verify all tabs render**

```bash
npm run dev
```

Open http://localhost:3000/cases → click on Priya Sharma → verify all 5 tabs render with data. Click a finding → verify detail drawer opens with stamps, reasoning, and review actions.

- [ ] **Step 15: Commit**

```bash
git add -A
git commit -m "feat: case review page with overview, documents, timeline, findings, and follow-ups"
```

---

## Task 10: Document Viewer Page

**Files:**
- Create: `src/app/cases/[id]/documents/[docId]/page.tsx`, `src/components/documents/document-viewer.tsx`, `src/components/documents/extracted-fields.tsx`
- Create: `src/app/api/documents/[id]/route.ts`

- [ ] **Step 1: Create src/app/api/documents/[id]/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const doc = await db.document.findUnique({
    where: { id },
    include: {
      pages: { orderBy: { pageNumber: "asc" } },
      extractedFacts: { orderBy: { confidence: "desc" } },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json(doc);
}
```

- [ ] **Step 2: Create src/components/documents/extracted-fields.tsx**

```tsx
"use client";

import { confidenceColor } from "@/lib/utils";

export function ExtractedFields({ facts }: { facts: any[] }) {
  if (facts.length === 0) {
    return <p className="text-sm text-muted-foreground">No fields extracted yet.</p>;
  }

  // Group by entity type
  const grouped = facts.reduce((acc: Record<string, any[]>, fact: any) => {
    const key = fact.entityType;
    if (!acc[key]) acc[key] = [];
    acc[key].push(fact);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([type, fields]) => (
        <div key={type}>
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 capitalize">
            {type.replace("_", " ")}
          </h4>
          <div className="space-y-1">
            {(fields as any[]).map((fact: any) => (
              <div
                key={fact.id}
                className="flex items-center justify-between py-1.5 px-2 rounded bg-muted/30 text-sm"
              >
                <div>
                  <span className="text-muted-foreground font-mono text-xs">{fact.fieldName}</span>
                  <p className="font-medium">{fact.fieldValue}</p>
                </div>
                <span className={`text-xs font-mono ${confidenceColor(fact.confidence)}`}>
                  {Math.round(fact.confidence * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create src/app/cases/[id]/documents/[docId]/page.tsx**

```tsx
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ExtractedFields } from "@/components/documents/extracted-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function DocumentViewerPage({
  params,
}: {
  params: Promise<{ id: string; docId: string }>;
}) {
  const { id, docId } = await params;

  const doc = await db.document.findUnique({
    where: { id: docId },
    include: {
      pages: { orderBy: { pageNumber: "asc" } },
      extractedFacts: { orderBy: [{ entityType: "asc" }, { confidence: "desc" }] },
    },
  });

  if (!doc) notFound();

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Link href={`/cases/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to case
          </Button>
        </Link>
        <h1 className="text-lg font-bold">{doc.filename}</h1>
        {doc.docType && (
          <Badge variant="secondary">{doc.docType.replace("_", " ")}</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Document pages */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Document Pages</h3>
          {doc.pages.length > 0 ? (
            doc.pages.map((page) => (
              <div key={page.id} className="border rounded-lg overflow-hidden">
                <div className="bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
                  Page {page.pageNumber}
                  {page.width && page.height && ` · ${page.width}×${page.height}`}
                </div>
                {page.rawText && (
                  <div className="p-3 text-xs font-mono whitespace-pre-wrap max-h-96 overflow-y-auto bg-muted/10">
                    {page.rawText}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground">
              <p className="text-sm">Document preview not available</p>
              <p className="text-xs mt-1">Run analysis to process document pages</p>
            </div>
          )}
        </div>

        {/* Extracted fields */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Extracted Fields ({doc.extractedFacts.length})
          </h3>
          <ExtractedFields facts={JSON.parse(JSON.stringify(doc.extractedFacts))} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify document viewer renders**

Open http://localhost:3000/cases → click Priya Sharma → Documents tab → click any document → should see split view with raw text and extracted fields.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: document viewer with split view of pages and extracted fields"
```

---

## Task 11: Workflow Templates + Audit Log + Export

**Files:**
- Create: `src/app/workflows/page.tsx`, `src/app/workflows/[id]/page.tsx`, `src/app/audit/page.tsx`, `src/app/api/audit/route.ts`, `src/app/api/cases/[id]/export/route.ts`, `src/components/workflows/workflow-list.tsx`, `src/components/workflows/workflow-editor.tsx`, `src/components/audit/audit-table.tsx`

- [ ] **Step 1: Create src/app/workflows/page.tsx**

```tsx
import { db } from "@/lib/db";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

export default async function WorkflowsPage() {
  const templates = await db.workflowTemplate.findMany({
    include: {
      requirements: { orderBy: { sortOrder: "asc" } },
      _count: { select: { cases: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Workflow Templates</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Visa requirement templates for case review. Sample workflows — not legal guidance.
      </p>

      <div className="space-y-3">
        {templates.map((t) => {
          const required = t.requirements.filter((r) => r.required).length;
          const optional = t.requirements.filter((r) => !r.required).length;

          return (
            <Link key={t.id} href={`/workflows/${t.id}`}>
              <Card className="hover:bg-muted/30 transition-colors cursor-pointer">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{t.name}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{t.description}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline">{t.jurisdiction}</Badge>
                      <Badge variant="secondary">{required} required</Badge>
                      <Badge variant="secondary">{optional} optional</Badge>
                      <Badge variant="outline">{t._count.cases} case{t._count.cases !== 1 ? "s" : ""}</Badge>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create src/app/workflows/[id]/page.tsx**

```tsx
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, Circle } from "lucide-react";
import Link from "next/link";

export default async function WorkflowDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const template = await db.workflowTemplate.findUnique({
    where: { id },
    include: { requirements: { orderBy: { sortOrder: "asc" } } },
  });

  if (!template) notFound();

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/workflows">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{template.name}</h1>
          <p className="text-sm text-muted-foreground">{template.jurisdiction} · v{template.version}</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{template.description}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Requirements ({template.requirements.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {template.requirements.map((req) => (
              <div key={req.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                {req.required ? (
                  <CheckCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{req.label}</span>
                    <Badge variant={req.required ? "destructive" : "secondary"} className="text-[10px]">
                      {req.required ? "REQUIRED" : "OPTIONAL"}
                    </Badge>
                  </div>
                  <div className="flex gap-1 mt-1">
                    {req.evidenceTypes.map((et) => (
                      <span key={et} className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">
                        {et}
                      </span>
                    ))}
                  </div>
                  {req.dateCoverageMonths && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Requires {req.dateCoverageMonths} months of coverage
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Create src/app/api/audit/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const caseId = searchParams.get("caseId");
  const eventType = searchParams.get("eventType");
  const limit = parseInt(searchParams.get("limit") ?? "100");

  const where: Record<string, unknown> = {};
  if (caseId) where.caseId = caseId;
  if (eventType) where.eventType = eventType;

  const events = await db.auditEvent.findMany({
    where,
    include: { case: { select: { applicantName: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(events);
}
```

- [ ] **Step 4: Create src/app/audit/page.tsx**

```tsx
import { db } from "@/lib/db";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export default async function AuditPage() {
  const events = await db.auditEvent.findMany({
    include: { case: { select: { applicantName: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Audit Log</h1>
      <p className="text-sm text-muted-foreground mb-6">
        {events.length} events recorded
      </p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Event</TableHead>
            <TableHead>Case</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                {formatDateTime(event.createdAt)}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="capitalize text-xs">
                  {event.eventType.replace("_", " ")}
                </Badge>
              </TableCell>
              <TableCell className="text-sm">
                {event.case?.applicantName ?? "—"}
              </TableCell>
              <TableCell className="text-xs font-mono text-muted-foreground max-w-xs truncate">
                {event.details ? JSON.stringify(event.details) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
```

- [ ] **Step 5: Create src/app/api/cases/[id]/export/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: true,
      claims: true,
      documents: { select: { id: true, filename: true, docType: true, status: true } },
      entities: true,
      findings: true,
      followUps: true,
    },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  await logAuditEvent(id, "export", { format: "json" });

  const report = {
    _disclaimer: "AI-assisted findings for human review. Not a legal determination. Sample workflows are not official government requirements.",
    exportedAt: new Date().toISOString(),
    case: {
      applicantName: caseData.applicantName,
      applicantDob: caseData.applicantDob,
      workflow: caseData.template.name,
      jurisdiction: caseData.template.jurisdiction,
      status: caseData.status,
      completenessScore: caseData.completenessScore,
      officerNotes: caseData.officerNotes,
      disposition: caseData.disposition,
    },
    claims: caseData.claims,
    documents: caseData.documents,
    entities: caseData.entities,
    findings: caseData.findings.map((f) => ({
      severity: f.severity,
      type: f.findingType,
      title: f.title,
      description: f.description,
      reasoning: f.reasoning,
      confidence: f.confidence,
      status: f.status,
      officerComment: f.officerComment,
    })),
    followUps: caseData.followUps,
  };

  return NextResponse.json(report, {
    headers: {
      "Content-Disposition": `attachment; filename="evidence-please-${caseData.applicantName.replace(/\s+/g, "-").toLowerCase()}-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
```

- [ ] **Step 6: Verify all pages render**

```bash
npm run dev
```

Check: /workflows (template list), /workflows/[id] (template detail), /audit (event log).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: workflow templates, audit log, and case export"
```

---

## Task 12: Worker Startup + Integration

**Files:**
- Create: `src/app/api/worker/route.ts` (or integrate into app startup)
- Modify: `src/app/layout.tsx` or create `src/lib/worker-init.ts`

- [ ] **Step 1: Create worker initialization**

Create `src/lib/worker-init.ts`:

```typescript
let workerStarted = false;

export async function ensureWorkerStarted() {
  if (workerStarted || typeof window !== "undefined") return;
  if (process.env.NODE_ENV === "test") return;

  workerStarted = true;

  try {
    const { startAnalysisWorker } = await import("@/worker/analysis-worker");
    startAnalysisWorker();
  } catch (error) {
    console.error("Failed to start analysis worker:", error);
    workerStarted = false;
  }
}
```

- [ ] **Step 2: Start worker in API routes**

Create `src/app/api/health/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { ensureWorkerStarted } from "@/lib/worker-init";

export async function GET() {
  await ensureWorkerStarted();
  return NextResponse.json({ status: "ok", timestamp: new Date().toISOString() });
}
```

- [ ] **Step 3: Trigger worker start from analyze route**

Add to the top of `src/app/api/cases/[id]/analyze/route.ts`:

```typescript
import { ensureWorkerStarted } from "@/lib/worker-init";
```

And at the start of the POST handler, add:

```typescript
await ensureWorkerStarted();
```

- [ ] **Step 4: Test end-to-end with mock adapter**

1. Ensure `MODEL_PROVIDER=mock` in `.env`
2. Run `npm run dev`
3. Create a new case → upload any PDF/image → click "Run Analysis"
4. Wait for polling to detect completion
5. Check Findings tab for mock-generated results

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: background worker integration with analysis pipeline"
```

---

## Task 13: README.md

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README.md**

Create `README.md` with the full content (see spec section 8 for requirements). Must include:

- Product overview with "Evidence, Please" branding
- Architecture diagram (text-based)
- Stack choices and rationale
- Prerequisites (Docker, Node 20, Ollama)
- Quick start with Docker Compose
- Quick start without Docker (local dev)
- Environment variables reference
- How Gemma 4 integration works (pipeline stages)
- How to switch between mock and Ollama
- How to pull and run Gemma 4 via Ollama
- Demo walkthrough (seeded data)
- Known limitations
- Human-review disclaimer
- Hackathon context (Gemma 4 Good Hackathon tracks)

Content should be comprehensive — this is what judges read. ~500-800 lines.

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: comprehensive README with setup, architecture, and demo guide"
```

---

## Task 14: PITCH.md

**Files:**
- Create: `PITCH.md`

- [ ] **Step 1: Write PITCH.md**

Create `PITCH.md` — presentation markdown covering (see spec section 8):

- **Slide 1:** Title + tagline
- **Slide 2:** The Problem — visa officers manually cross-reference 10-20 documents per case, high error rate, slow processing
- **Slide 3:** Current pain — statistics on processing times, error rates, document fraud
- **Slide 4:** The Solution — Evidence, Please overview
- **Slide 5:** Product walkthrough — dashboard, upload, analysis, findings, timeline
- **Slide 6:** Example findings — real contradictions found by the system
- **Slide 7:** Why local/private AI — sensitive PII, compliance requirements, Gemma 4 via Ollama
- **Slide 8:** How it works — 4-stage pipeline architecture
- **Slide 9:** Impact metrics — estimated processing time reduction, accuracy improvement
- **Slide 10:** Market — visa offices, migration agents, compliance teams, HR departments
- **Slide 11:** Safety & Trust — explainability, audit trail, human-in-the-loop, confidence scores
- **Slide 12:** Risks and mitigations
- **Slide 13:** Future roadmap — multi-language, face matching, integration with government systems
- **Slide 14:** Disclaimer — not legal advice, not fraud determination
- **Slide 15:** Call to action / demo URL

Each slide should be a `## Slide N: Title` section with bullet points that translate well to presentation slides.

- [ ] **Step 2: Commit**

```bash
git add PITCH.md
git commit -m "docs: PITCH.md presentation deck for hackathon submission"
```

---

## Task 15: Docker Polish + Final Verification

**Files:**
- Modify: `docker-compose.yml` (if needed), `Dockerfile` (if needed), `package.json` (scripts)

- [ ] **Step 1: Add npm scripts for common operations**

Add to `package.json` scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "db:migrate": "prisma migrate deploy",
    "db:seed": "prisma db seed",
    "db:reset": "prisma migrate reset --force",
    "db:studio": "prisma studio",
    "worker": "tsx src/worker/analysis-worker.ts",
    "docker:up": "docker compose up -d",
    "docker:down": "docker compose down",
    "docker:build": "docker compose build",
    "docker:logs": "docker compose logs -f app",
    "ollama:pull": "docker compose exec ollama ollama pull gemma4:4b"
  }
}
```

- [ ] **Step 2: Create .dockerignore**

Create `.dockerignore`:

```
node_modules
.next
.git
.env
uploads
.superpowers
tmp
docs
*.md
!README.md
```

- [ ] **Step 3: Verify Docker build**

```bash
docker compose build app
```

Expected: build succeeds.

- [ ] **Step 4: Verify full Docker Compose startup**

```bash
docker compose up -d postgres redis
# Wait for postgres to be healthy
sleep 5
npm run db:migrate
npm run db:seed
npm run dev
```

Verify app works at http://localhost:3000 with seeded data.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: Docker polish, npm scripts, and .dockerignore"
```

---

## Self-Review Checklist

- [x] **Spec coverage:** All 12 spec sections have corresponding tasks
  - Sections 1-3 (Architecture): Tasks 1, 5, 12
  - Section 4 (Schema): Task 2
  - Section 5 (Pipeline): Tasks 4, 5
  - Section 6 (UI): Tasks 7, 8, 9, 10, 11
  - Section 7 (Seed data): Task 6
  - Section 8 (Deliverables): Tasks 13, 14, 15
  - Sections 9-12 (Auth, Disclaimers, Tracks, Scope): Woven throughout
- [x] **Placeholder scan:** No TBDs, TODOs, or "fill in later" in any task
- [x] **Type consistency:** ModelAdapter interface, Zod schemas, and Prisma types used consistently across tasks
- [x] **File paths consistent:** All imports use `@/` alias matching the file structure
- [x] **Function names consistent:** `getModelAdapter`, `extractFromPage`, `normalizeEntities`, `analyzeConsistency` used consistently between service files and worker
