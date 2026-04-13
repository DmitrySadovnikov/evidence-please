"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileUp, MessageSquare } from "lucide-react";

const priorityColors: Record<string, string> = {
  high: "bg-red-900/30 text-red-400",
  medium: "bg-amber-900/30 text-amber-400",
  low: "bg-slate-800 text-slate-400",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export function CaseFollowups({ caseData }: { caseData: any }) {
  if (caseData.followUps.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No follow-up requests. Run analysis to generate suggested actions.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {caseData.followUps.map((fu: any) => (
        <Card key={fu.id}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              {fu.requestType === "document" ? (
                <FileUp className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
              ) : (
                <MessageSquare className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${priorityColors[fu.priority]}`}
                  >
                    {fu.priority}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {fu.requestType}
                  </Badge>
                </div>
                <p className="text-sm">{fu.description}</p>
                {fu.suggestedDocTypes.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {fu.suggestedDocTypes.map((dt: string) => (
                      <span
                        key={dt}
                        className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono"
                      >
                        {dt}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
