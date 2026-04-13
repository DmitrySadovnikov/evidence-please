"use client";

import { Card, CardContent } from "@/components/ui/card";
import { StampBadge, severityToStamp } from "@/components/stamps/stamp-badge";
import { ChevronRight } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function FindingCard({
  finding,
  onClick,
}: {
  finding: any;
  onClick: () => void;
}) {
  return (
    <Card
      className="cursor-pointer hover:bg-muted/30 transition-colors"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <StampBadge variant={severityToStamp(finding.severity)}>
                {finding.findingType.replace("_", " ")}
              </StampBadge>
              {finding.status !== "open" && (
                <StampBadge
                  variant={finding.status === "reviewed" ? "reviewed" : "dismissed"}
                >
                  {finding.status}
                </StampBadge>
              )}
            </div>
            <h4 className="text-sm font-medium">{finding.title}</h4>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {finding.description}
            </p>
            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
              <span>Confidence: {Math.round(finding.confidence * 100)}%</span>
              <span>
                {finding.sourceFacts.length} source
                {finding.sourceFacts.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  );
}
