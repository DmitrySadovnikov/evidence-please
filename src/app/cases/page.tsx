import { db } from "@/lib/db";
import { CaseTable } from "@/components/cases/case-table";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";

export const dynamic = "force-dynamic";

export default async function CasesPage() {
  const cases = await db.case.findMany({
    include: {
      template: { select: { name: true, jurisdiction: true } },
      _count: { select: { documents: true, findings: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Cases</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {cases.length} case{cases.length !== 1 ? "s" : ""} total
          </p>
        </div>
        <NewCaseDialog />
      </div>
      <CaseTable cases={JSON.parse(JSON.stringify(cases))} />
    </div>
  );
}
