import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, Circle } from "lucide-react";
import Link from "next/link";

export default async function WorkflowDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const template = await db.workflowTemplate.findUnique({
    where: { id },
    include: { requirements: { orderBy: { sortOrder: "asc" } } },
  });

  if (!template) notFound();

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/workflows">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{template.name}</h1>
          <p className="text-sm text-muted-foreground">
            {template.jurisdiction} · v{template.version}
          </p>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{template.description}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Requirements ({template.requirements.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {template.requirements.map((req) => (
              <div
                key={req.id}
                className="flex items-start gap-3 py-2 border-b last:border-0"
              >
                {req.required ? (
                  <CheckCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{req.label}</span>
                    <Badge
                      variant={req.required ? "destructive" : "secondary"}
                      className="text-[10px]"
                    >
                      {req.required ? "REQUIRED" : "OPTIONAL"}
                    </Badge>
                  </div>
                  <div className="flex gap-1 mt-1">
                    {req.evidenceTypes.map((et) => (
                      <span
                        key={et}
                        className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded"
                      >
                        {et}
                      </span>
                    ))}
                  </div>
                  {req.dateCoverageMonths && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Requires {req.dateCoverageMonths} months of coverage
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
