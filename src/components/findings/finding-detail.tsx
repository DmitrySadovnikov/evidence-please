"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StampBadge, severityToStamp } from "@/components/stamps/stamp-badge";
import { useState } from "react";
import { useRouter } from "next/navigation";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function FindingDetail({
  finding,
  open,
  onClose,
}: {
  finding: any;
  open: boolean;
  onClose: () => void;
}) {
  const [comment, setComment] = useState(finding?.officerComment ?? "");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  if (!finding) return null;

  async function handleReview(status: "reviewed" | "dismissed") {
    setSaving(true);
    await fetch(`/api/findings/${finding.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, officerComment: comment }),
    });
    setSaving(false);
    router.refresh();
    onClose();
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-[500px] sm:max-w-[500px] overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center gap-3 mb-1">
            <StampBadge variant={severityToStamp(finding.severity)} size="large">
              {finding.findingType.replace("_", " ")}
            </StampBadge>
          </div>
          <SheetTitle className="text-left">{finding.title}</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6 p-4">
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Description
            </h4>
            <p className="text-sm">{finding.description}</p>
          </div>

          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Reasoning
            </h4>
            <p className="text-sm bg-muted/50 p-3 rounded-md font-mono text-xs leading-relaxed">
              {finding.reasoning}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Confidence
              </h4>
              <span className="text-2xl font-bold">
                {Math.round(finding.confidence * 100)}%
              </span>
            </div>
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Sources
              </h4>
              <span className="text-2xl font-bold">{finding.sourceFacts.length}</span>
            </div>
          </div>

          {finding.sourceFacts.length > 0 && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                Source Documents
              </h4>
              <div className="space-y-1">
                {finding.sourceFacts.map((ref: string, i: number) => (
                  <div
                    key={i}
                    className="text-xs font-mono bg-muted/30 px-2 py-1 rounded"
                  >
                    {ref}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t pt-4">
            <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Officer Review
            </h4>
            <Textarea
              placeholder="Add notes about this finding..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mb-3"
            />
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => handleReview("reviewed")}
                disabled={saving}
              >
                Mark Reviewed
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleReview("dismissed")}
                disabled={saving}
              >
                Dismiss
              </Button>
            </div>
          </div>

          <div className="text-[10px] text-muted-foreground bg-muted/30 p-2 rounded">
            AI-assisted finding for human review. Not a legal determination. All findings
            require officer verification.
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
