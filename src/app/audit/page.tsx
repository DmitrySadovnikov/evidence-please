import { db } from "@/lib/db";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const events = await db.auditEvent.findMany({
    include: { case: { select: { applicantName: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Audit Log</h1>
      <p className="text-sm text-muted-foreground mb-6">{events.length} events recorded</p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Event</TableHead>
            <TableHead>Case</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                {formatDateTime(event.createdAt)}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="capitalize text-xs">
                  {event.eventType.replace("_", " ")}
                </Badge>
              </TableCell>
              <TableCell className="text-sm">{event.case?.applicantName ?? "—"}</TableCell>
              <TableCell className="text-xs font-mono text-muted-foreground max-w-xs truncate">
                {event.details ? JSON.stringify(event.details) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
