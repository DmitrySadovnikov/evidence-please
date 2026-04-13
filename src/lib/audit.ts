import { db } from "./db";
import type { Prisma } from "@prisma/client";

export async function logAuditEvent(
  caseId: string | null,
  eventType: string,
  details?: Prisma.InputJsonValue
): Promise<void> {
  await db.auditEvent.create({
    data: {
      caseId,
      eventType,
      details: details ?? undefined,
    },
  });
}
