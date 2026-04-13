import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { enqueueAnalysis } from "@/lib/queue";
import { ensureWorkerStarted } from "@/lib/worker-init";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await ensureWorkerStarted();
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: { documents: true },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  if (caseData.documents.length === 0) {
    return NextResponse.json({ error: "No documents uploaded" }, { status: 400 });
  }

  const run = await db.analysisRun.create({
    data: { caseId: id, status: "queued" },
  });

  await db.case.update({
    where: { id },
    data: { status: "analyzing" },
  });

  await enqueueAnalysis(id, run.id);

  return NextResponse.json({ runId: run.id, status: "queued" });
}
