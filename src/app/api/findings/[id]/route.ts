import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";
import { reviewFindingSchema } from "@/types";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = reviewFindingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const finding = await db.finding.update({
    where: { id },
    data: {
      status: parsed.data.status,
      officerComment: parsed.data.officerComment,
    },
  });

  await logAuditEvent(finding.caseId, "finding_reviewed", {
    findingId: id,
    status: parsed.data.status,
  });

  return NextResponse.json(finding);
}
