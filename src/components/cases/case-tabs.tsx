"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CaseOverview } from "./case-overview";
import { CaseDocuments } from "./case-documents";
import { CaseTimeline } from "./case-timeline";
import { CaseFindings } from "./case-findings";
import { CaseFollowups } from "./case-followups";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function CaseTabs({ caseData }: { caseData: any }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const criticalCount = caseData.findings.filter((f: any) => f.severity === "critical").length;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const warningCount = caseData.findings.filter((f: any) => f.severity === "warning").length;

  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="documents">Documents ({caseData.documents.length})</TabsTrigger>
        <TabsTrigger value="timeline">Timeline</TabsTrigger>
        <TabsTrigger value="findings">
          Findings
          {criticalCount + warningCount > 0 && (
            <span className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white font-bold">
              {criticalCount + warningCount}
            </span>
          )}
        </TabsTrigger>
        <TabsTrigger value="followups">Follow-ups ({caseData.followUps.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-4">
        <CaseOverview caseData={caseData} />
      </TabsContent>
      <TabsContent value="documents" className="mt-4">
        <CaseDocuments caseData={caseData} />
      </TabsContent>
      <TabsContent value="timeline" className="mt-4">
        <CaseTimeline caseData={caseData} />
      </TabsContent>
      <TabsContent value="findings" className="mt-4">
        <CaseFindings caseData={caseData} />
      </TabsContent>
      <TabsContent value="followups" className="mt-4">
        <CaseFollowups caseData={caseData} />
      </TabsContent>
    </Tabs>
  );
}
