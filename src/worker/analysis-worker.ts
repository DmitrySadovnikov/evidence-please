import { Worker, Job } from "bullmq";
import { getRedisConnection, ANALYSIS_QUEUE_NAME, type AnalysisJobData } from "@/lib/queue";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";
import { ingestDocument } from "@/services/document-ingestion";
import { extractFromPage, getExtractionPromptVersion } from "@/services/extraction";
import { normalizeEntities, type FactForNormalization } from "@/services/normalization";
import { analyzeConsistency, type ConsistencyInput } from "@/services/consistency-analysis";
import type {
  CaseStatus,
  DocType,
  DocumentStatus,
  EntityType,
  FindingSeverity,
  FindingType,
  FollowUpPriority,
  AnalysisStatus,
} from "@prisma/client";

async function processAnalysis(job: Job<AnalysisJobData>) {
  const { caseId, runId } = job.data;

  // Mark run as running
  await db.analysisRun.update({
    where: { id: runId },
    data: { status: "running" satisfies AnalysisStatus, startedAt: new Date() },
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
      data: { status: "processing" satisfies DocumentStatus },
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

        const pageRecord = await db.documentPage.findFirst({
          where: { documentId: doc.id, pageNumber: page.pageNumber },
        });

        // Update page with raw text
        if (pageRecord) {
          await db.documentPage.update({
            where: { id: pageRecord.id },
            data: { rawText: result.raw_text },
          });
        }

        // Set doc type from first page (highest confidence)
        if (!docType || result.classification_confidence > (docTypeConfidence ?? 0)) {
          docType = result.doc_type;
          docTypeConfidence = result.classification_confidence;
        }

        // Save extracted facts
        for (const field of result.fields) {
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
          status: "extracted" satisfies DocumentStatus,
          docType: (docType ?? "other") as DocType,
          classificationConfidence: docTypeConfidence,
        },
      });

      documentsProcessed++;
    } catch (error) {
      await db.document.update({
        where: { id: doc.id },
        data: { status: "failed" satisfies DocumentStatus },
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
        entityType: entity.type as EntityType,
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
        severity: finding.severity as FindingSeverity,
        findingType: finding.type as FindingType,
        title: finding.title,
        description: finding.description,
        reasoning: finding.reasoning,
        sourceFacts: finding.sources.map((s) => `${s.doc_id}:${s.page ?? 1}`),
        confidence: finding.confidence,
      },
    });

    // Link follow-ups to findings where relevant
    const relatedFollowUp = consistencyResult.follow_ups.find((fu) =>
      fu.description.toLowerCase().includes(
        finding.title.toLowerCase().split(" ").slice(0, 3).join(" ")
      )
    );
    if (relatedFollowUp) {
      await db.followUpRequest.create({
        data: {
          caseId,
          findingId: created.id,
          requestType: relatedFollowUp.type,
          description: relatedFollowUp.description,
          suggestedDocTypes: relatedFollowUp.suggested_doc_types ?? [],
          priority: relatedFollowUp.priority as FollowUpPriority,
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
          priority: followUp.priority as FollowUpPriority,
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
      status: "reviewed" satisfies CaseStatus,
      completenessScore: consistencyResult.completeness_score,
      flagCount: findingCount,
    },
  });

  // Update run
  const totalFindings = await db.finding.count({ where: { caseId } });
  await db.analysisRun.update({
    where: { id: runId },
    data: {
      status: "completed" satisfies AnalysisStatus,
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

function mapFieldToEntityType(fieldName: string): EntityType {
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
      db.analysisRun
        .update({
          where: { id: job.data.runId },
          data: { status: "failed", error: err.message, completedAt: new Date() },
        })
        .catch(console.error);

      db.case
        .update({
          where: { id: job.data.caseId },
          data: { status: "draft" },
        })
        .catch(console.error);
    }
  });

  console.log("Analysis worker started");
  return worker;
}
