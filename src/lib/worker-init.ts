let workerStarted = false;

export async function ensureWorkerStarted() {
  if (workerStarted || typeof window !== "undefined") return;
  if (process.env.NODE_ENV === "test") return;

  workerStarted = true;

  try {
    const { startAnalysisWorker } = await import("@/worker/analysis-worker");
    startAnalysisWorker();
  } catch (error) {
    console.error("Failed to start analysis worker:", error);
    workerStarted = false;
  }
}
