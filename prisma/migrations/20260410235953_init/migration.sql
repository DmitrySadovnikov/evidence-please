-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('draft', 'analyzing', 'reviewed', 'closed');

-- CreateEnum
CREATE TYPE "ClaimType" AS ENUM ('identity', 'address_history', 'employment_history', 'education', 'income', 'residence_duration', 'language_proficiency', 'other');

-- CreateEnum
CREATE TYPE "DocType" AS ENUM ('passport', 'licence', 'payslip', 'lease', 'utility_bill', 'employment_letter', 'education_cert', 'resume', 'bank_statement', 'skills_assessment', 'language_test', 'police_clearance', 'health_insurance', 'tax_return', 'other');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('uploaded', 'processing', 'extracted', 'failed');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('person', 'address', 'employer', 'education', 'income', 'document_meta');

-- CreateEnum
CREATE TYPE "FindingSeverity" AS ENUM ('critical', 'warning', 'info');

-- CreateEnum
CREATE TYPE "FindingType" AS ENUM ('contradiction', 'gap', 'unsupported', 'missing', 'ambiguous');

-- CreateEnum
CREATE TYPE "FindingStatus" AS ENUM ('open', 'reviewed', 'dismissed');

-- CreateEnum
CREATE TYPE "FollowUpPriority" AS ENUM ('high', 'medium', 'low');

-- CreateEnum
CREATE TYPE "FollowUpStatus" AS ENUM ('pending', 'resolved');

-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('queued', 'running', 'completed', 'failed');

-- CreateTable
CREATE TABLE "workflow_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "jurisdiction" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_requirements" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "evidence_types" TEXT[],
    "claim_type" TEXT,
    "date_coverage_months" INTEGER,
    "rules" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "workflow_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "applicant_name" TEXT NOT NULL,
    "applicant_dob" TIMESTAMP(3),
    "applicant_email" TEXT,
    "applicant_phone" TEXT,
    "status" "CaseStatus" NOT NULL DEFAULT 'draft',
    "completeness_score" DOUBLE PRECISION,
    "flag_count" INTEGER NOT NULL DEFAULT 0,
    "officer_notes" TEXT,
    "disposition" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_claims" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "claim_type" "ClaimType" NOT NULL,
    "description" TEXT NOT NULL,
    "value" JSONB,
    "date_from" TIMESTAMP(3),
    "date_to" TIMESTAMP(3),

    CONSTRAINT "applicant_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "page_count" INTEGER,
    "doc_type" "DocType",
    "classification_confidence" DOUBLE PRECISION,
    "status" "DocumentStatus" NOT NULL DEFAULT 'uploaded',
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_pages" (
    "id" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "page_number" INTEGER NOT NULL,
    "image_path" TEXT NOT NULL,
    "raw_text" TEXT,
    "width" INTEGER,
    "height" INTEGER,

    CONSTRAINT "document_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "extracted_facts" (
    "id" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "page_id" TEXT,
    "entity_type" "EntityType" NOT NULL,
    "field_name" TEXT NOT NULL,
    "field_value" TEXT NOT NULL,
    "date_from" TIMESTAMP(3),
    "date_to" TIMESTAMP(3),
    "confidence" DOUBLE PRECISION NOT NULL,
    "raw_source_text" TEXT,
    "gemma_model" TEXT,
    "extraction_prompt_version" TEXT,

    CONSTRAINT "extracted_facts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entities" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "entity_type" "EntityType" NOT NULL,
    "canonical_value" TEXT NOT NULL,
    "variants" TEXT[],
    "first_seen_doc_id" TEXT,
    "last_seen_doc_id" TEXT,
    "date_from" TIMESTAMP(3),
    "date_to" TIMESTAMP(3),

    CONSTRAINT "entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "findings" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "severity" "FindingSeverity" NOT NULL,
    "finding_type" "FindingType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "reasoning" TEXT NOT NULL,
    "requirement_id" TEXT,
    "source_facts" TEXT[],
    "confidence" DOUBLE PRECISION NOT NULL,
    "status" "FindingStatus" NOT NULL DEFAULT 'open',
    "officer_comment" TEXT,

    CONSTRAINT "findings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follow_up_requests" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "finding_id" TEXT,
    "request_type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "suggested_doc_types" TEXT[],
    "priority" "FollowUpPriority" NOT NULL DEFAULT 'medium',
    "status" "FollowUpStatus" NOT NULL DEFAULT 'pending',

    CONSTRAINT "follow_up_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL,
    "case_id" TEXT,
    "event_type" TEXT NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_runs" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "status" "AnalysisStatus" NOT NULL DEFAULT 'queued',
    "gemma_model" TEXT,
    "total_tokens" INTEGER,
    "documents_processed" INTEGER,
    "findings_generated" INTEGER,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "error" TEXT,

    CONSTRAINT "analysis_runs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "workflow_requirements" ADD CONSTRAINT "workflow_requirements_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "workflow_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "workflow_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_claims" ADD CONSTRAINT "applicant_claims_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "document_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entities" ADD CONSTRAINT "entities_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "findings" ADD CONSTRAINT "findings_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "workflow_requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_requests" ADD CONSTRAINT "follow_up_requests_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_requests" ADD CONSTRAINT "follow_up_requests_finding_id_fkey" FOREIGN KEY ("finding_id") REFERENCES "findings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_runs" ADD CONSTRAINT "analysis_runs_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
