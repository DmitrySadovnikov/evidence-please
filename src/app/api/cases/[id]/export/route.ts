import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const caseData = await db.case.findUnique({
    where: { id },
    include: {
      template: true,
      claims: true,
      documents: { select: { id: true, filename: true, docType: true, status: true } },
      entities: true,
      findings: true,
      followUps: true,
    },
  });

  if (!caseData) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  await logAuditEvent(id, "export", { format: "json" });

  const report = {
    _disclaimer:
      "AI-assisted findings for human review. Not a legal determination. Sample workflows are not official government requirements.",
    exportedAt: new Date().toISOString(),
    case: {
      applicantName: caseData.applicantName,
      applicantDob: caseData.applicantDob,
      workflow: caseData.template.name,
      jurisdiction: caseData.template.jurisdiction,
      status: caseData.status,
      completenessScore: caseData.completenessScore,
      officerNotes: caseData.officerNotes,
      disposition: caseData.disposition,
    },
    claims: caseData.claims,
    documents: caseData.documents,
    entities: caseData.entities,
    findings: caseData.findings.map((f) => ({
      severity: f.severity,
      type: f.findingType,
      title: f.title,
      description: f.description,
      reasoning: f.reasoning,
      confidence: f.confidence,
      status: f.status,
      officerComment: f.officerComment,
    })),
    followUps: caseData.followUps,
  };

  return NextResponse.json(report, {
    headers: {
      "Content-Disposition": `attachment; filename="evidence-please-${caseData.applicantName
        .replace(/\s+/g, "-")
        .toLowerCase()}-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
