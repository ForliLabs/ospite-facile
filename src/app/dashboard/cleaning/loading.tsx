import { CardSkeleton, Skeleton, TableSkeleton } from "@/components/ui";

export default function CleaningLoading() {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 shadow-lg shadow-indigo-200">
        <Skeleton className="h-4 w-48 bg-indigo-400/30" />
        <Skeleton className="mt-4 h-10 w-2/3 bg-indigo-400/30" />
        <Skeleton className="mt-3 h-4 w-1/2 bg-indigo-400/30" />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </section>

      <TableSkeleton rows={6} cols={5} />
    </div>
  );
}
