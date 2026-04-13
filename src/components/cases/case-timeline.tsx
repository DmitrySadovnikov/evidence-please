"use client";

import { EvidenceTimeline } from "@/components/timeline/evidence-timeline";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function CaseTimeline({ caseData }: { caseData: any }) {
  const entries = caseData.entities
    .filter(
      (e: any) =>
        e.dateFrom && ["employer", "address", "education"].includes(e.entityType)
    )
    .map((entity: any) => {
      const category =
        entity.entityType === "employer"
          ? "employment"
          : entity.entityType === "address"
            ? "address"
            : "education";

      const hasIssue = caseData.findings.some(
        (f: any) =>
          f.title
            .toLowerCase()
            .includes(entity.canonicalValue.toLowerCase().split(" ")[0].toLowerCase()) ||
          (f.findingType === "gap" && category === "employment")
      );

      return {
        label: entity.canonicalValue,
        category,
        dateFrom: entity.dateFrom,
        dateTo: entity.dateTo,
        source: entity.variants.join(", "),
        hasIssue,
      };
    });

  return (
    <div>
      <h3 className="text-base font-medium mb-4">Evidence Timeline</h3>
      <EvidenceTimeline entries={entries} />
    </div>
  );
}
