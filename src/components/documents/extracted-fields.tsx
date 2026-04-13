"use client";

import { confidenceColor } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function ExtractedFields({ facts }: { facts: any[] }) {
  if (facts.length === 0) {
    return <p className="text-sm text-muted-foreground">No fields extracted yet.</p>;
  }

  const grouped = facts.reduce((acc: Record<string, any[]>, fact: any) => {
    const key = fact.entityType;
    if (!acc[key]) acc[key] = [];
    acc[key].push(fact);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([type, fields]) => (
        <div key={type}>
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 capitalize">
            {type.replace("_", " ")}
          </h4>
          <div className="space-y-1">
            {(fields as any[]).map((fact: any) => (
              <div
                key={fact.id}
                className="flex items-center justify-between py-1.5 px-2 rounded bg-muted/30 text-sm"
              >
                <div>
                  <span className="text-muted-foreground font-mono text-xs">
                    {fact.fieldName}
                  </span>
                  <p className="font-medium">{fact.fieldValue}</p>
                </div>
                <span
                  className={`text-xs font-mono ${confidenceColor(fact.confidence)}`}
                >
                  {Math.round(fact.confidence * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
