import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CaseTabs } from "@/components/cases/case-tabs";

export default async function CaseReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: { include: { requirements: { orderBy: { sortOrder: "asc" } } } },
      claims: true,
      documents: {
        include: { pages: true, extractedFacts: true },
        orderBy: { uploadedAt: "desc" },
      },
      entities: true,
      findings: { orderBy: [{ severity: "asc" }, { confidence: "desc" }] },
      followUps: { orderBy: { priority: "asc" } },
      analysisRuns: { orderBy: { startedAt: "desc" }, take: 1 },
    },
  });

  if (!caseData) notFound();

  const serialized = JSON.parse(JSON.stringify(caseData));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{caseData.applicantName}</h1>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                caseData.status === "reviewed"
                  ? "bg-green-900/30 text-green-400"
                  : caseData.status === "analyzing"
                    ? "bg-blue-900/30 text-blue-400 animate-pulse"
                    : caseData.status === "closed"
                      ? "bg-slate-800 text-slate-400"
                      : "bg-slate-800 text-slate-300"
              }`}
            >
              {caseData.status}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {caseData.template.name} · {caseData.template.jurisdiction}
          </p>
        </div>
      </div>
      <CaseTabs caseData={serialized} />
    </div>
  );
}
