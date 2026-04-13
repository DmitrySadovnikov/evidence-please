"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

interface WorkflowTemplate {
  id: string;
  name: string;
  jurisdiction: string;
}

export function NewCaseDialog() {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      fetch("/api/workflows")
        .then((r) => r.json())
        .then(setTemplates);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId: form.get("templateId"),
        applicantName: form.get("applicantName"),
        applicantDob: form.get("applicantDob") || undefined,
        applicantEmail: form.get("applicantEmail") || undefined,
        applicantPhone: form.get("applicantPhone") || undefined,
      }),
    });

    if (res.ok) {
      const newCase = await res.json();
      setOpen(false);
      router.push(`/cases/${newCase.id}`);
      router.refresh();
    }

    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus className="mr-1.5 h-4 w-4" />
            New Case
          </Button>
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Case</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="templateId">Workflow Template</Label>
            <Select name="templateId" required>
              <SelectTrigger>
                <SelectValue placeholder="Select visa workflow..." />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} ({t.jurisdiction})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="applicantName">Applicant Name</Label>
            <Input name="applicantName" required placeholder="Full legal name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="applicantDob">Date of Birth</Label>
              <Input name="applicantDob" type="date" />
            </div>
            <div>
              <Label htmlFor="applicantPhone">Phone</Label>
              <Input name="applicantPhone" placeholder="+61 ..." />
            </div>
          </div>
          <div>
            <Label htmlFor="applicantEmail">Email</Label>
            <Input name="applicantEmail" type="email" placeholder="applicant@email.com" />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating..." : "Create Case"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
