"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { FolderOpen, Shield, ClipboardList } from "lucide-react";

const navigation = [
  { name: "Cases", href: "/cases", icon: FolderOpen },
  { name: "Workflows", href: "/workflows", icon: ClipboardList },
  { name: "Audit Log", href: "/audit", icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-56 flex-col border-r border-border bg-slate-950 text-slate-300">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-600 text-white font-black text-sm">
          E
        </div>
        <div>
          <div className="font-bold text-sm text-white leading-tight">Evidence, Please</div>
          <div className="text-[10px] text-slate-500 leading-tight">Document Review System</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-600 px-2 mb-2">
          Review
        </div>
        {navigation.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                isActive
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-800 px-4 py-3">
        <div className="text-[10px] text-slate-600">
          AI-assisted findings for human review.
          <br />
          Not a legal determination.
        </div>
      </div>
    </aside>
  );
}
