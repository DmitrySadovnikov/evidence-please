import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const caseId = searchParams.get("caseId");
  const eventType = searchParams.get("eventType");
  const limit = parseInt(searchParams.get("limit") ?? "100");

  const where: Prisma.AuditEventWhereInput = {};
  if (caseId) where.caseId = caseId;
  if (eventType) where.eventType = eventType;

  const events = await db.auditEvent.findMany({
    where,
    include: { case: { select: { applicantName: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json(events);
}
