export interface ModelResponse {
  text: string;
  tokensUsed?: number;
}

export interface ModelAdapter {
  extractFromImage(imageBase64: string, prompt: string): Promise<ModelResponse>;
  analyze(prompt: string): Promise<ModelResponse>;
  isAvailable(): Promise<boolean>;
  readonly modelName: string;
}

export async function callWithRetry(
  fn: () => Promise<ModelResponse>,
  retryPrompt: string,
  maxRetries: number = 3
): Promise<ModelResponse> {
  void retryPrompt;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxRetries - 1) {
        console.warn(`Model call attempt ${attempt + 1} failed: ${lastError.message}. Retrying...`);
      }
    }
  }

  throw lastError ?? new Error("All retry attempts failed");
}

export async function getModelAdapter(): Promise<ModelAdapter> {
  const provider = process.env.MODEL_PROVIDER || "mock";

  switch (provider) {
    case "ollama": {
      const { OllamaAdapter } = await import("./ollama-adapter");
      return new OllamaAdapter();
    }
    case "mock": {
      const { MockAdapter } = await import("./mock-adapter");
      return new MockAdapter();
    }
    default:
      throw new Error(`Unknown MODEL_PROVIDER: ${provider}. Use "ollama" or "mock".`);
  }
}
