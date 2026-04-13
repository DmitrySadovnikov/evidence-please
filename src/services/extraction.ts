import { readFileBuffer } from "@/lib/storage";
import { getModelAdapter, callWithRetry } from "./model-adapter";
import { parseJsonResponse } from "./json-parser";
import { readFile } from "fs/promises";
import { join } from "path";
import type { PageExtractionResult } from "@/types";

const PROMPT_VERSION = "v1";

async function getPromptTemplate(name: string): Promise<string> {
  const promptPath = join(process.cwd(), "prompts", `${name}.txt`);
  return readFile(promptPath, "utf-8");
}

export async function extractFromPage(
  imagePath: string
): Promise<{ result: PageExtractionResult; tokensUsed: number; model: string }> {
  const adapter = await getModelAdapter();
  const prompt = await getPromptTemplate("classify-and-extract");
  const imageBuffer = await readFileBuffer(imagePath);
  const imageBase64 = imageBuffer.toString("base64");

  const response = await callWithRetry(
    () => adapter.extractFromImage(imageBase64, prompt),
    "Return ONLY valid JSON. No markdown, no explanation.",
    3
  );

  const parsed = parseJsonResponse(response.text) as PageExtractionResult;

  return {
    result: parsed,
    tokensUsed: response.tokensUsed ?? 0,
    model: adapter.modelName,
  };
}

export function getExtractionPromptVersion(): string {
  return PROMPT_VERSION;
}
