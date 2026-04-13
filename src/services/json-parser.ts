export function parseJsonResponse(text: string): unknown {
  // Try direct parse
  try {
    return JSON.parse(text);
  } catch {
    // Try extracting from markdown code blocks
    const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch {
        // Fall through
      }
    }

    // Try finding JSON object/array in the text
    const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch {
        // Fall through
      }
    }

    throw new Error(`Failed to parse JSON from response: ${text.slice(0, 200)}`);
  }
}

export function validateAndParse<T>(
  text: string,
  schema: { parse: (data: unknown) => T }
): T {
  const parsed = parseJsonResponse(text);
  return schema.parse(parsed);
}
