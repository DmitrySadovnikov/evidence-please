"use client";

interface TimelineEntry {
  label: string;
  category: "employment" | "address" | "education";
  dateFrom: string;
  dateTo: string | null;
  source: string;
  hasIssue: boolean;
}

const categoryColors = {
  employment: { bg: "bg-blue-500/20", border: "border-blue-500", text: "text-blue-400" },
  address: { bg: "bg-green-500/20", border: "border-green-500", text: "text-green-400" },
  education: { bg: "bg-purple-500/20", border: "border-purple-500", text: "text-purple-400" },
};

export function EvidenceTimeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        No timeline data available. Run analysis to generate timelines.
      </p>
    );
  }

  const allDates = entries.flatMap((e) => [
    new Date(e.dateFrom).getTime(),
    e.dateTo ? new Date(e.dateTo).getTime() : Date.now(),
  ]);
  const minDate = Math.min(...allDates);
  const maxDate = Math.max(...allDates);
  const range = maxDate - minDate || 1;

  const categories = ["employment", "address", "education"] as const;

  return (
    <div className="space-y-6">
      <div className="relative h-6">
        {Array.from(
          new Set(
            entries.flatMap((e) => {
              const start = new Date(e.dateFrom).getFullYear();
              const end = e.dateTo
                ? new Date(e.dateTo).getFullYear()
                : new Date().getFullYear();
              const years: number[] = [];
              for (let y = start; y <= end; y++) years.push(y);
              return years;
            })
          )
        )
          .sort()
          .map((year) => {
            const pos = ((new Date(year, 0, 1).getTime() - minDate) / range) * 100;
            return (
              <span
                key={year}
                className="absolute text-[10px] text-muted-foreground"
                style={{ left: `${Math.max(0, Math.min(95, pos))}%` }}
              >
                {year}
              </span>
            );
          })}
      </div>

      {categories.map((cat) => {
        const catEntries = entries.filter((e) => e.category === cat);
        if (catEntries.length === 0) return null;
        const colors = categoryColors[cat];

        return (
          <div key={cat}>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-xs font-medium uppercase tracking-wider ${colors.text}`}
              >
                {cat}
              </span>
            </div>
            <div className="relative h-10 bg-muted/30 rounded">
              {catEntries.map((entry, i) => {
                const start =
                  ((new Date(entry.dateFrom).getTime() - minDate) / range) * 100;
                const end =
                  (((entry.dateTo ? new Date(entry.dateTo).getTime() : Date.now()) -
                    minDate) /
                    range) *
                  100;
                const width = Math.max(end - start, 1);

                return (
                  <div
                    key={i}
                    className={`absolute top-1 bottom-1 rounded ${colors.bg} ${colors.border} border ${
                      entry.hasIssue ? "border-red-500 bg-red-500/10" : ""
                    }`}
                    style={{ left: `${start}%`, width: `${width}%` }}
                    title={`${entry.label}\n${entry.dateFrom} → ${entry.dateTo ?? "present"}\nSource: ${entry.source}`}
                  >
                    <span className="px-1.5 text-[10px] font-medium truncate block leading-8">
                      {entry.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {entries.some((e) => e.hasIssue) && (
        <div className="flex items-center gap-2 text-xs text-red-400">
          <span className="inline-block h-3 w-3 rounded border border-red-500 bg-red-500/10" />
          Red border indicates a flagged gap or discrepancy
        </div>
      )}
    </div>
  );
}
