"use client";

import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { DocumentGrid } from "@/components/documents/document-grid";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function CaseDocuments({ caseData }: { caseData: any }) {
  const router = useRouter();
  const [analyzing, setAnalyzing] = useState(false);

  async function triggerAnalysis() {
    setAnalyzing(true);
    await fetch(`/api/cases/${caseData.id}/analyze`, { method: "POST" });
    router.refresh();
    const interval = setInterval(async () => {
      const res = await fetch(`/api/cases/${caseData.id}`);
      const updated = await res.json();
      if (updated.status !== "analyzing") {
        clearInterval(interval);
        setAnalyzing(false);
        router.refresh();
      }
    }, 3000);
  }

  return (
    <div className="space-y-4">
      <UploadDropzone caseId={caseData.id} />

      {caseData.documents.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {caseData.documents.length} document
            {caseData.documents.length !== 1 ? "s" : ""} uploaded
          </p>
          <Button
            onClick={triggerAnalysis}
            disabled={analyzing || caseData.status === "analyzing"}
            size="sm"
          >
            <Play className="mr-1.5 h-4 w-4" />
            {analyzing || caseData.status === "analyzing" ? "Analyzing..." : "Run Analysis"}
          </Button>
        </div>
      )}

      <DocumentGrid documents={caseData.documents} caseId={caseData.id} />
    </div>
  );
}
