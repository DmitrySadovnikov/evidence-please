import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCaseSchema } from "@/types";
import { logAuditEvent } from "@/lib/audit";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const status = searchParams.get("status");
  const templateId = searchParams.get("templateId");

  const where: Prisma.CaseWhereInput = {};
  if (status) where.status = status as Prisma.CaseWhereInput["status"];
  if (templateId) where.templateId = templateId;

  const cases = await db.case.findMany({
    where,
    include: {
      template: { select: { name: true, jurisdiction: true } },
      _count: { select: { documents: true, findings: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(cases);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createCaseSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const newCase = await db.case.create({
    data: {
      templateId: parsed.data.templateId,
      applicantName: parsed.data.applicantName,
      applicantDob: parsed.data.applicantDob ? new Date(parsed.data.applicantDob) : null,
      applicantEmail: parsed.data.applicantEmail || null,
      applicantPhone: parsed.data.applicantPhone || null,
    },
    include: { template: { select: { name: true } } },
  });

  await logAuditEvent(newCase.id, "case_created", { templateName: newCase.template.name });

  return NextResponse.json(newCase, { status: 201 });
}
