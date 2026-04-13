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
