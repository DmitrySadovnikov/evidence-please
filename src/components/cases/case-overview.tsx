"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, AlertTriangle, MinusCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function CaseOverview({ caseData }: { caseData: any }) {
  const score = caseData.completenessScore ?? 0;

  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Applicant Profile */}
      <Card className="col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Applicant Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-y-3 text-sm">
            <div>
              <span className="text-muted-foreground">Name</span>
              <p className="font-medium">{caseData.applicantName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Date of Birth</span>
              <p className="font-medium">
                {caseData.applicantDob ? formatDate(caseData.applicantDob) : "—"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Email</span>
              <p className="font-medium">{caseData.applicantEmail ?? "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Phone</span>
              <p className="font-medium">{caseData.applicantPhone ?? "—"}</p>
            </div>
          </div>

          {caseData.claims.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium mb-2">Applicant Claims</p>
              <div className="space-y-2">
                {caseData.claims.map((claim: any) => (
                  <div key={claim.id} className="text-sm p-2 rounded bg-muted/50">
                    <span className="font-mono text-xs text-muted-foreground capitalize">
                      {claim.claimType.replace("_", " ")}
                    </span>
                    <p>{claim.description}</p>
                    {(claim.dateFrom || claim.dateTo) && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {claim.dateFrom ? formatDate(claim.dateFrom) : "?"} —{" "}
                        {claim.dateTo ? formatDate(claim.dateTo) : "present"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Card */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Completeness</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 mb-2">
              <span className="text-3xl font-bold">{Math.round(score * 100)}%</span>
            </div>
            <Progress value={score * 100} className="h-3" />
            <p className="text-xs text-muted-foreground mt-2">
              Evidence coverage across all requirements
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Documents</span>
              <span className="font-medium">{caseData.documents.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Findings</span>
              <span className="font-medium">{caseData.findings.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Follow-ups</span>
              <span className="font-medium">{caseData.followUps.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requirements Checklist */}
      <Card className="col-span-3">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Requirements Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {caseData.template.requirements.map((req: any) => {
              const hasEvidence = caseData.documents.some((d: any) =>
                req.evidenceTypes.includes(d.docType)
              );
              const hasFinding = caseData.findings.some(
                (f: any) =>
                  f.requirementId === req.id ||
                  f.title.toLowerCase().includes(req.label.toLowerCase().split(" ")[0])
              );
              const isMissing = caseData.findings.some(
                (f: any) =>
                  f.findingType === "missing" &&
                  f.description.toLowerCase().includes(req.label.toLowerCase().split(" ")[0])
              );

              return (
                <div
                  key={req.id}
                  className="flex items-center gap-2 py-1.5 px-2 rounded text-sm"
                >
                  {isMissing ? (
                    <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  ) : hasEvidence && !hasFinding ? (
                    <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                  ) : hasEvidence && hasFinding ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  ) : (
                    <MinusCircle className="h-4 w-4 text-slate-500 flex-shrink-0" />
                  )}
                  <span className={!req.required ? "text-muted-foreground" : ""}>
                    {req.label}
                  </span>
                  {!req.required && (
                    <span className="text-[10px] text-muted-foreground ml-auto">OPTIONAL</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
