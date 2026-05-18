import { Skeleton } from "@/components/ui";

export default function CalendarCenterLoading() {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 shadow-lg shadow-indigo-200">
        <Skeleton className="h-4 w-48 bg-indigo-400/30" />
        <Skeleton className="mt-4 h-10 w-2/3 bg-indigo-400/30" />
        <Skeleton className="mt-3 h-4 w-1/2 bg-indigo-400/30" />
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20 rounded-xl" variant="rectangular" />
            <Skeleton className="h-8 w-20 rounded-xl" variant="rectangular" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={`h-${i}`} className="h-4 w-full" />
          ))}
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" variant="rectangular" />
          ))}
        </div>
      </section>
    </div>
  );
}
