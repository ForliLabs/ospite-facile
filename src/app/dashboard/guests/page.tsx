import { requireAuth } from "@/lib/auth";
import { getGuestsPageData } from "@/lib/live-data";
import { GuestsTables } from "./guests-tables";

export default async function GuestsPage() {
  const session = await requireAuth();
  const { currentGuests, upcomingGuests } = await getGuestsPageData(session.userId);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione ospiti</h1>
        <p className="mt-2 text-sm text-slate-500">
          Stato documenti, check-in e comunicazioni centralizzate per gli arrivi in corso e futuri.
        </p>
      </div>

      <GuestsTables currentGuests={currentGuests} upcomingGuests={upcomingGuests} />
    </div>
  );
}
