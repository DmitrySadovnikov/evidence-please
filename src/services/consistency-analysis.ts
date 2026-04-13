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
  const adapter = await getModelAdapter();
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
