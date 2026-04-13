export const analysisStatusValues = ["queued", "running", "completed", "failed"] as const;
export type AnalysisStatusType = (typeof analysisStatusValues)[number];

export interface AnalysisProgress {
  runId: string;
  status: AnalysisStatusType;
  stage: "ingestion" | "extraction" | "normalization" | "analysis" | "complete";
  documentsProcessed: number;
  totalDocuments: number;
  currentDocument?: string;
  message?: string;
}
