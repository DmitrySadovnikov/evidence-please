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
