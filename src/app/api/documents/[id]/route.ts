import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const doc = await db.document.findUnique({
    where: { id },
    include: {
      pages: { orderBy: { pageNumber: "asc" } },
      extractedFacts: { orderBy: { confidence: "desc" } },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json(doc);
}
