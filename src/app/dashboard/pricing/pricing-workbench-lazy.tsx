"use client";

import dynamic from "next/dynamic";
import { CardSkeleton, Skeleton } from "@/components/ui";
import type { PricingWorkbenchProps } from "./pricing-workbench";

const PricingWorkbench = dynamic<PricingWorkbenchProps>(
  () => import("./pricing-workbench").then((module) => module.PricingWorkbench),
  {
    loading: () => (
      <div className="space-y-6">
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </section>
        <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="mt-4 h-4 w-2/3" />
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <CardSkeleton key={`event-${index}`} />
            ))}
          </div>
        </section>
      </div>
    ),
  }
);

export function LazyPricingWorkbench(props: PricingWorkbenchProps) {
  return <PricingWorkbench {...props} />;
}
