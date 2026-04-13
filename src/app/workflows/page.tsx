import { db } from "@/lib/db";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WorkflowsPage() {
  const templates = await db.workflowTemplate.findMany({
    include: {
      requirements: { orderBy: { sortOrder: "asc" } },
      _count: { select: { cases: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Workflow Templates</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Visa requirement templates for case review. Sample workflows — not legal guidance.
      </p>

      <div className="space-y-3">
        {templates.map((t) => {
          const required = t.requirements.filter((r) => r.required).length;
          const optional = t.requirements.filter((r) => !r.required).length;

          return (
            <Link key={t.id} href={`/workflows/${t.id}`}>
              <Card className="hover:bg-muted/30 transition-colors cursor-pointer">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{t.name}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{t.description}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline">{t.jurisdiction}</Badge>
                      <Badge variant="secondary">{required} required</Badge>
                      <Badge variant="secondary">{optional} optional</Badge>
                      <Badge variant="outline">
                        {t._count.cases} case{t._count.cases !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
