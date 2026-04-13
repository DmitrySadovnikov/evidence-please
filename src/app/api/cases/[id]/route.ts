import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: { include: { requirements: { orderBy: { sortOrder: "asc" } } } },
      claims: true,
      documents: { include: { pages: true }, orderBy: { uploadedAt: "desc" } },
      entities: true,
      findings: { orderBy: [{ severity: "asc" }, { confidence: "desc" }] },
      followUps: { orderBy: { priority: "asc" } },
      analysisRuns: { orderBy: { startedAt: "desc" }, take: 1 },
    },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  return NextResponse.json(caseData);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const updated = await db.case.update({
    where: { id },
    data: {
      officerNotes: body.officerNotes,
      disposition: body.disposition,
      status: body.status,
    },
  });

  return NextResponse.json(updated);
}
