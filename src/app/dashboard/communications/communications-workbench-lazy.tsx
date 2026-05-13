"use client";

import dynamic from "next/dynamic";
import { Skeleton, TableSkeleton } from "@/components/ui";
import type { CommunicationsWorkbenchProps } from "./communications-workbench";

const CommunicationsWorkbench = dynamic<CommunicationsWorkbenchProps>(
  () => import("./communications-workbench").then((module) => module.CommunicationsWorkbench),
  {
    loading: () => (
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-3 h-4 w-2/3" />
        <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <TableSkeleton rows={4} cols={2} />
          <div className="space-y-3 rounded-2xl border border-slate-100 p-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-24 w-full" variant="rectangular" />
          </div>
        </div>
      </section>
    ),
  }
);

export function LazyCommunicationsWorkbench(props: CommunicationsWorkbenchProps) {
  return <CommunicationsWorkbench {...props} />;
}
