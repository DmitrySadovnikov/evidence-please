import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { saveFile } from "@/lib/storage";
import { logAuditEvent } from "@/lib/audit";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${Date.now()}-${file.name}`;
  const filePath = await saveFile(id, filename, buffer);

  const document = await db.document.create({
    data: {
      caseId: id,
      filename: file.name,
      mimeType: file.type,
      filePath,
      fileSize: buffer.length,
      status: "uploaded",
    },
  });

  await logAuditEvent(id, "upload", { documentId: document.id, filename: file.name });

  return NextResponse.json(document, { status: 201 });
}
