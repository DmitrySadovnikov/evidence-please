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
