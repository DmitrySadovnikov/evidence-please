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
  const adapter = await getModelAdapter();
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
