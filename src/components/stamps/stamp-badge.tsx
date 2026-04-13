import { cn } from "@/lib/utils";

type StampVariant = "critical" | "warning" | "info" | "consistent" | "reviewed" | "dismissed";

interface StampBadgeProps {
  variant: StampVariant;
  children: React.ReactNode;
  size?: "default" | "large";
  className?: string;
}

const variantLabels: Record<string, StampVariant> = {
  contradiction: "critical",
  gap: "warning",
  unsupported: "warning",
  missing: "warning",
  ambiguous: "info",
  critical: "critical",
  warning: "warning",
  info: "info",
  open: "critical",
  reviewed: "reviewed",
  dismissed: "dismissed",
};

export function StampBadge({ variant, children, size = "default", className }: StampBadgeProps) {
  return (
    <span
      className={cn(
        "stamp",
        `stamp-${variant}`,
        size === "large" && "stamp-large",
        className
      )}
    >
      {children}
    </span>
  );
}

export function severityToStamp(severity: string): StampVariant {
  return variantLabels[severity] ?? "info";
}

export function statusToStamp(status: string): StampVariant {
  return variantLabels[status] ?? "info";
}
