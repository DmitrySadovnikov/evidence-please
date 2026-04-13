# Evidence, Please

**Visa Evidence Consistency Review — powered by Gemma 4**

*Gemma 4 Good Hackathon · Civic Tech · Main Track · Safety & Trust Prize · Ollama Prize*

---

## Slide 1: Title

# Evidence, Please

### Catch the contradictions humans miss, in minutes not hours.

AI-assisted cross-document review for visa & immigration caseworkers.
Built on Gemma 4, running 100% locally via Ollama.

---

## Slide 2: The Problem

### Visa officers drown in paperwork.

- A single skilled-worker application arrives as **10-20 documents**: passports, payslips, bank statements, employment letters, degree certificates, utility bills, rental contracts, tax returns.
- Each document is in a different format, sometimes in a different language, often scanned at a different angle.
- The officer's job: cross-reference every claim against every document. Catch the contradictions. Flag what's missing. Decide.
- And do it again. And again. Thousands of times a year.

**The math doesn't work.** The volume keeps growing, the caseload doesn't shrink, and the errors compound.

---

## Slide 3: The Pain

### What that looks like in numbers.

- **Median processing time** for a skilled-worker visa in high-volume jurisdictions: 6-18 months, often held up on evidence review alone.
- **Backlog** at major immigration agencies: hundreds of thousands of pending cases.
- **Error rate** on first-pass review: estimated 10-30% of approved cases would have been flagged if a second reviewer had cross-referenced every claim.
- **Fraud surface:** synthetic payslips, photoshopped employment letters, and mismatched addresses are common — and tedious to catch manually.
- **Human cost:** officer burnout, applicant anxiety, families kept apart for months while the paperwork waits in a queue.

The bottleneck isn't the decision. The bottleneck is the cross-reference.

---

## Slide 4: The Solution

### Evidence, Please.

An AI-assisted review console that:

1. **Ingests** the whole pile of documents at once.
2. **Extracts** structured facts from every page — with per-field confidence.
3. **Normalizes** names, addresses, employers, and dates across the case.
4. **Cross-references** everything against the visa workflow's requirements.
5. **Surfaces** contradictions, gaps, and missing evidence as reviewable findings.
6. **Leaves the decision** to the human officer, with full reasoning and audit trail.

Officers go from hours-per-case to minutes-per-case — without losing any of the rigor.

---

## Slide 5: Product Walkthrough

### What the officer sees.

- **Dashboard** — every open case, status, completeness score, and flag count at a glance.
- **Upload** — drag-and-drop the whole applicant file into the case.
- **One click "Analyze"** — the 4-stage Gemma 4 pipeline runs asynchronously.
- **Review console with 5 tabs:**
  - **Overview** — applicant profile, claims, workflow requirements, completeness ring.
  - **Documents** — grid view with per-document extraction preview.
  - **Timeline** — horizontal evidence timeline grouped by category.
  - **Findings** — ink-stamp badges: critical, warning, info.
  - **Follow-ups** — suggested clarifications to request from the applicant.
- **Finding drawer** — reasoning, source references, confidence, officer review controls.
- **Export** — one-click JSON report for the case file.

---

## Slide 6: Example Findings

### Real contradictions the system catches.

From the seeded demo cases:

- **Case A — AU Skilled Worker (Priya Sharma)**
  - **Critical:** Driver's licence address doesn't match employment letter address.
  - **Warning:** 4-month employment gap in 2024 not explained in any document.
  - **Warning:** Payslips cover only 2 of the 6 months required by the workflow.
  - **Info:** Applicant's name appears in three spelling variants across documents.

- **Case B — US H-1B (James Chen)**
  - **Critical:** Resume claims 10 years engineering experience — employment letters account for 6.
  - **Critical:** Degree is in Marketing, role is Software Engineer. Specialty-occupation red flag.
  - **Warning:** No LCA / prevailing-wage determination attached.

Every finding comes with its reasoning, sources, and confidence. No black box.

---

## Slide 7: Why Local, Private AI

### Sensitive PII must stay on-prem.

- Visa files contain the most intimate data a person has: birth certificates, biometrics, bank history, children's names, medical disclosures, addresses of family members.
- Sending that to a third-party cloud API is a **compliance non-starter** — GDPR, HIPAA-adjacent rules, sovereign immigration data regulations.
- **Gemma 4 via Ollama** runs entirely on the officer's workstation or the agency's private servers. No data leaves the host. No vendor logs. No model provider retention policies to audit.
- The Model Adapter interface makes this a one-line swap — `MODEL_PROVIDER=mock` for demos, `MODEL_PROVIDER=ollama` for real inference. Same code, zero network dependence.

**Ollama Prize:** 100% local Gemma 4, zero external API calls.

---

## Slide 8: How It Works — The 4-Stage Pipeline

### Each stage is a separate Gemma 4 pass with its own prompt.

```
Upload ──► Ingest ──► Extract ──► Normalize ──► Analyze ──► Review
                │         │            │             │
                │         │            │             │
           pdfjs-dist  per-page     case-wide     consistency
           + sharp    classify +    entity        against
                      fields        merging       workflow
                      (Gemma 4)     (Gemma 4)     (Gemma 4)
```

- **Stage 1 — Ingest:** PDF → rasterized page images. Images normalized via sharp.
- **Stage 2 — Extract:** Per-page Gemma 4 call → `doc_type`, fields, confidence, raw text.
- **Stage 3 — Normalize:** Case-wide Gemma 4 call → canonical entities with variants + sources.
- **Stage 4 — Analyze:** Gemma 4 cross-references claims × workflow × entities → findings + follow-ups.

All four stages logged to an immutable audit trail with token counts.

---

## Slide 9: Impact

### What this unlocks for a working officer.

- **Time per case:** estimated 3-5x faster initial review (hours → minutes on the cross-reference step).
- **Error surface:** structural contradictions that humans routinely miss (date arithmetic, cross-document address mismatches, spelling-variant name collisions) get flagged by default.
- **Completeness score:** officers see instantly how far the evidence is from satisfying the workflow template — no more chasing missing payslips three weeks in.
- **Institutional memory:** the audit trail captures every finding, every dismissal, every comment — feeds future training and QA review.
- **Applicant experience:** fewer round-trips, faster decisions, clearer follow-up requests.

This is force-multiplication, not replacement. Every officer keeps their judgment, gains a tireless pre-reader.

---

## Slide 10: Market

### Who needs this.

- **Government visa & immigration offices** — the primary target. Case backlogs in the hundreds of thousands across AU, US, UK, CA, EU.
- **Registered migration agents** — private practices handling dozens of cases in parallel, currently using spreadsheets and color-coded folders.
- **Corporate HR & mobility teams** — companies sponsoring H-1B, intra-company transfers, relocation packages.
- **Compliance teams at universities** — international student admissions, I-20 documentation, proof-of-funds review.
- **Legal aid & refugee support NGOs** — where volunteer reviewers need to move fast without losing rigor.

Any workflow where a human cross-references a pile of PDFs against a checklist is a candidate.

---

## Slide 11: Safety & Trust

### Four things are baked into the product — not bolted on.

1. **Explainability by default.** Every finding carries its own `reasoning` field and `sourceFacts` array. The UI surfaces both in the finding drawer so the officer can verify the chain of evidence before accepting anything.
2. **Confidence scores everywhere.** Field-level from extraction, classification-level per document, finding-level from analysis. Nothing gets hidden behind a green checkmark.
3. **Immutable audit trail.** Every action — upload, extraction, finding generation, officer review, export — is appended to `AuditEvent`. No delete path. Full accountability.
4. **Human-in-the-loop by design.** Findings start as `open`. An officer must explicitly mark each one as `reviewed` or `dismissed` with optional notes. Nothing ever auto-accepts.

Plus the disclaimer on every finding drawer: *AI-assisted for human review. Not a legal determination.*

**Safety & Trust Prize target.**

---

## Slide 12: Risks & Mitigations

### Known failure modes, and what we do about them.

- **Hallucinated fields on dense forms.** Gemma 4 E4B is small. Mitigation: per-field confidence scores visible in UI, officer verification required, future upgrade to larger model is a config swap.
- **Entity normalization false merges.** Two people with similar names. Mitigation: variant list surfaced in timeline UI, officer can split manually, every merge carries source provenance.
- **Workflow template misuse.** Sample templates are illustrative, not official. Mitigation: explicit disclaimer on every finding, template editor forthcoming, no reliance on shipped templates for real work.
- **Bias in the underlying model.** Gemma 4 inherits whatever training biases it has. Mitigation: the system never makes a decision, only surfaces evidence for review. Officer remains accountable.
- **No authentication in MVP.** Mitigation: deploy only in trusted local environment; RBAC is first post-hackathon addition.

---

## Slide 13: Roadmap

### What comes after the hackathon.

**Near-term (v0.2):**
- Authentication + per-officer RBAC
- Multi-language support (Mandarin, Hindi, Arabic, Spanish) for OCR and prompts
- Template editor — build your own workflow requirements
- Batch upload and bulk analysis

**Medium-term (v0.5):**
- Face matching between passport photo and other ID documents
- Signature consistency detection
- Fraud-signal heuristics (metadata analysis, font inconsistency, splice detection)
- Side-by-side document viewer with highlighted fact sources

**Long-term (v1.0):**
- Integration with government case-management systems
- Fine-tuned Gemma variants per jurisdiction
- Translation memory and terminology glossaries
- Collaborative review (second-officer sign-off workflow)

---

## Slide 14: Disclaimer

### What Evidence, Please is NOT.

- **Not legal advice.** Nothing the system outputs is a legal opinion or a recommendation to an applicant.
- **Not an immigration decision.** The officer decides. The system surfaces evidence.
- **Not a fraud determination.** A flag is a question to ask, not a verdict.
- **Not a replacement for training.** Officers still need to know their workflow, their jurisdiction's rules, and their agency's policy.
- **Sample workflows are illustrative only.** The AU Skilled Worker and US H-1B templates shipped with the demo are not official government requirements. Do not use for real casework.

Evidence, Please is an **assistive tool**. The human stays in charge. That's the only way AI belongs in consequential decisions about real people.

---

## Slide 15: Try It

### Demo & Code

```bash
git clone <repo-url> evidence-please
cd evidence-please
cp .env.example .env
docker compose up -d
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed
open http://localhost:3000
```

**Demo mode:** `MODEL_PROVIDER=mock` (zero setup, runs on any laptop).
**Real mode:** `MODEL_PROVIDER=ollama` + `docker compose exec ollama ollama pull gemma4:4b`.

- **Repo:** see README.md for full docs
- **Hackathon tracks:** Main Track · Safety & Trust · Ollama
- **License:** MIT

### Thank you.

*Built for the Gemma 4 Good Hackathon. Every finding is AI-assisted and for human review only.*
