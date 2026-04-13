import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ExtractedFields } from "@/components/documents/extracted-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function DocumentViewerPage({
  params,
}: {
  params: Promise<{ id: string; docId: string }>;
}) {
  const { id, docId } = await params;

  const doc = await db.document.findUnique({
    where: { id: docId },
    include: {
      pages: { orderBy: { pageNumber: "asc" } },
      extractedFacts: { orderBy: [{ entityType: "asc" }, { confidence: "desc" }] },
    },
  });

  if (!doc) notFound();

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Link href={`/cases/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to case
          </Button>
        </Link>
        <h1 className="text-lg font-bold">{doc.filename}</h1>
        {doc.docType && (
          <Badge variant="secondary">{doc.docType.replace("_", " ")}</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Document Pages</h3>
          {doc.pages.length > 0 ? (
            doc.pages.map((page) => (
              <div key={page.id} className="border rounded-lg overflow-hidden">
                <div className="bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
                  Page {page.pageNumber}
                  {page.width && page.height && ` · ${page.width}×${page.height}`}
                </div>
                {page.rawText && (
                  <div className="p-3 text-xs font-mono whitespace-pre-wrap max-h-96 overflow-y-auto bg-muted/10">
                    {page.rawText}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground">
              <p className="text-sm">Document preview not available</p>
              <p className="text-xs mt-1">Run analysis to process document pages</p>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">
            Extracted Fields ({doc.extractedFacts.length})
          </h3>
          <ExtractedFields facts={JSON.parse(JSON.stringify(doc.extractedFacts))} />
        </div>
      </div>
    </div>
  );
}
