"use client";

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { StampBadge } from "@/components/stamps/stamp-badge";
import { formatDate } from "@/lib/utils";

interface CaseRow {
  id: string;
  applicantName: string;
  status: string;
  completenessScore: number | null;
  flagCount: number;
  createdAt: string;
  updatedAt: string;
  template: { name: string; jurisdiction: string };
  _count: { documents: number; findings: number };
}

const statusColors: Record<string, string> = {
  draft: "bg-slate-500",
  analyzing: "bg-blue-500 animate-pulse",
  reviewed: "bg-green-600",
  closed: "bg-slate-700",
};

export function CaseTable({ cases }: { cases: CaseRow[] }) {
  if (cases.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">No cases yet</p>
        <p className="text-sm mt-1">Create a new case to get started.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Applicant</TableHead>
          <TableHead>Workflow</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Completeness</TableHead>
          <TableHead>Flags</TableHead>
          <TableHead>Docs</TableHead>
          <TableHead>Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cases.map((c) => (
          <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50">
            <TableCell>
              <Link href={`/cases/${c.id}`} className="font-medium hover:underline">
                {c.applicantName}
              </Link>
            </TableCell>
            <TableCell>
              <div className="text-sm">{c.template.name}</div>
              <div className="text-xs text-muted-foreground">{c.template.jurisdiction}</div>
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="capitalize">
                <span
                  className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                    statusColors[c.status] ?? "bg-slate-500"
                  }`}
                />
                {c.status}
              </Badge>
            </TableCell>
            <TableCell>
              {c.completenessScore != null ? (
                <div className="flex items-center gap-2">
                  <Progress value={c.completenessScore * 100} className="h-2 w-20" />
                  <span className="text-xs text-muted-foreground">
                    {Math.round(c.completenessScore * 100)}%
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell>
              {c.flagCount > 0 ? (
                <StampBadge variant={c.flagCount >= 3 ? "critical" : "warning"}>
                  {c.flagCount}
                </StampBadge>
              ) : (
                <span className="text-xs text-muted-foreground">0</span>
              )}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">{c._count.documents}</TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDate(c.updatedAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
