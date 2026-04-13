"use client";

import { useState } from "react";
import { FindingCard } from "@/components/findings/finding-card";
import { FindingDetail } from "@/components/findings/finding-detail";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function CaseFindings({ caseData }: { caseData: any }) {
  const [selectedFinding, setSelectedFinding] = useState<any>(null);

  const critical = caseData.findings.filter((f: any) => f.severity === "critical");
  const warnings = caseData.findings.filter((f: any) => f.severity === "warning");
  const info = caseData.findings.filter((f: any) => f.severity === "info");

  if (caseData.findings.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No findings yet. Upload documents and run analysis to generate findings.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {critical.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-red-400 mb-2">
              Critical ({critical.length})
            </h3>
            <div className="space-y-2">
              {critical.map((f: any) => (
                <FindingCard
                  key={f.id}
                  finding={f}
                  onClick={() => setSelectedFinding(f)}
                />
              ))}
            </div>
          </div>
        )}

        {warnings.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-amber-400 mb-2">
              Warnings ({warnings.length})
            </h3>
            <div className="space-y-2">
              {warnings.map((f: any) => (
                <FindingCard
                  key={f.id}
                  finding={f}
                  onClick={() => setSelectedFinding(f)}
                />
              ))}
            </div>
          </div>
        )}

        {info.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-blue-400 mb-2">
              Information ({info.length})
            </h3>
            <div className="space-y-2">
              {info.map((f: any) => (
                <FindingCard
                  key={f.id}
                  finding={f}
                  onClick={() => setSelectedFinding(f)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <FindingDetail
        finding={selectedFinding}
        open={!!selectedFinding}
        onClose={() => setSelectedFinding(null)}
      />
    </>
  );
}
