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
