import { CardSkeleton, Skeleton, TableSkeleton } from "@/components/ui";

export function DashboardRouteLoading() {
  return (
    <div className="space-y-8" role="status" aria-busy="true" aria-label="Caricamento sezione…">
      <section className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-10 w-2/3" />
        <Skeleton className="mt-3 h-4 w-1/2" />
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <CardSkeleton key={index} />
        ))}
      </section>
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <TableSkeleton rows={6} cols={4} />
      </section>
    </div>
  );
}
