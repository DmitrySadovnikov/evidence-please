import { Queue } from "bullmq";
import IORedis from "ioredis";

let connection: IORedis | null = null;

export function getRedisConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export const ANALYSIS_QUEUE_NAME = "analysis";

let analysisQueue: Queue | null = null;

export function getAnalysisQueue(): Queue {
  if (!analysisQueue) {
    analysisQueue = new Queue(ANALYSIS_QUEUE_NAME, {
      connection: getRedisConnection(),
    });
  }
  return analysisQueue;
}

export interface AnalysisJobData {
  caseId: string;
  runId: string;
}

export async function enqueueAnalysis(caseId: string, runId: string): Promise<void> {
  const queue = getAnalysisQueue();
  await queue.add("analyze-case", { caseId, runId } satisfies AnalysisJobData, {
    attempts: 1,
    removeOnComplete: 100,
    removeOnFail: 50,
  });
}
