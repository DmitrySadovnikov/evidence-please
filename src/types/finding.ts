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
