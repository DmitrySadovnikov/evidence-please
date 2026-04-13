import { NextResponse } from "next/server";
import { ensureWorkerStarted } from "@/lib/worker-init";

export async function GET() {
  await ensureWorkerStarted();
  return NextResponse.json({ status: "ok", timestamp: new Date().toISOString() });
}
