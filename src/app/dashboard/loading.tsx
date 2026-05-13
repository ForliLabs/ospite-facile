import { CardSkeleton, Skeleton } from "@/components/ui";

export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      {/* Hero banner skeleton */}
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 shadow-lg shadow-indigo-200">
        <Skeleton className="h-4 w-48 bg-indigo-400/30" />
        <Skeleton className="mt-4 h-10 w-2/3 bg-indigo-400/30" />
        <Skeleton className="mt-3 h-4 w-1/2 bg-indigo-400/30" />
      </section>

      {/* KPI cards + agenda sidebar */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
        <aside className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-6 w-40" />
          <div className="mt-4 space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-2xl" />
            ))}
          </div>
        </aside>
      </section>

      {/* Check-in / check-out cards */}
      <section className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-6 w-10 rounded-full" variant="rectangular" />
            </div>
            <div className="mt-4 space-y-3">
              {Array.from({ length: 2 }).map((_, row) => (
                <Skeleton key={row} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Calendar overview */}
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="mt-2 h-4 w-80" />
        <div className="mt-6 space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </section>
    </div>
  );
}
