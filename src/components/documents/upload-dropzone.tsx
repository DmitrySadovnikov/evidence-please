"use client";

import { useState, useCallback } from "react";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";

export function UploadDropzone({ caseId }: { caseId: string }) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const router = useRouter();

  const handleUpload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploading(true);

      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);

        await fetch(`/api/cases/${caseId}/documents`, {
          method: "POST",
          body: form,
        });
      }

      setUploading(false);
      router.refresh();
    },
    [caseId, router]
  );

  return (
    <div
      className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        dragOver
          ? "border-blue-500 bg-blue-500/5"
          : "border-border hover:border-muted-foreground/50"
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleUpload(e.dataTransfer.files);
      }}
    >
      <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
      <p className="text-sm font-medium">
        {uploading ? "Uploading..." : "Drop documents here or click to upload"}
      </p>
      <p className="text-xs text-muted-foreground mt-1">
        PDF, JPG, PNG — passports, payslips, letters, certificates
      </p>
      <input
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png"
        className="absolute inset-0 opacity-0 cursor-pointer"
        onChange={(e) => handleUpload(e.target.files)}
        disabled={uploading}
      />
    </div>
  );
}
