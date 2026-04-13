"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Image as ImageIcon, Loader2 } from "lucide-react";
import Link from "next/link";

const docTypeLabels: Record<string, string> = {
  passport: "Passport",
  licence: "Driver Licence",
  payslip: "Payslip",
  lease: "Lease Agreement",
  utility_bill: "Utility Bill",
  employment_letter: "Employment Letter",
  education_cert: "Education Certificate",
  resume: "Resume / CV",
  bank_statement: "Bank Statement",
  skills_assessment: "Skills Assessment",
  language_test: "Language Test",
  police_clearance: "Police Clearance",
  health_insurance: "Health Insurance",
  tax_return: "Tax Return",
  other: "Other Document",
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export function DocumentGrid({
  documents,
  caseId,
}: {
  documents: any[];
  caseId: string;
}) {
  if (documents.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No documents uploaded yet. Drop files above to get started.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3">
      {documents.map((doc) => (
        <Link key={doc.id} href={`/cases/${caseId}/documents/${doc.id}`}>
          <Card className="hover:bg-muted/30 transition-colors cursor-pointer">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {doc.mimeType?.startsWith("image/") ? (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.filename}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {doc.docType && (
                      <Badge variant="secondary" className="text-[10px]">
                        {docTypeLabels[doc.docType] ?? doc.docType}
                      </Badge>
                    )}
                    {doc.status === "processing" && (
                      <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
                    )}
                    {doc.status === "extracted" && (
                      <span className="text-[10px] text-green-500">Extracted</span>
                    )}
                    {doc.status === "failed" && (
                      <span className="text-[10px] text-red-500">Failed</span>
                    )}
                  </div>
                  {doc.classificationConfidence != null && (
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {Math.round(doc.classificationConfidence * 100)}% confidence
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
