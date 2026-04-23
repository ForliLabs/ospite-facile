import {
  getPlatformLabel,
  generateResponseTemplate,
  getRatingStars,
} from "@/lib/review-manager";
import type { ReviewPlatform, ReviewSentiment } from "@/lib/review-manager";
import { properties, getPropertyName } from "@/lib/data";

// Sample reviews for demo
const sampleReviews = [
  {
    id: "rev-1",
    propertyId: properties[0]?.id ?? "p1",
    guestName: "Thomas Schmidt",
    platform: "airbnb" as ReviewPlatform,
    rating: 5,
    reviewText: "Appartamento fantastico! Pulito, accogliente e perfetto per la nostra vacanza. Host gentilissimo e sempre disponibile. Consigliato!",
    sentiment: "positive" as ReviewSentiment,
    responseText: "Grazie Thomas! Siamo felici che vi siate trovati bene. Vi aspettiamo!",
    receivedAt: "2026-01-18",
  },
  {
    id: "rev-2",
    propertyId: properties[1]?.id ?? "p2",
    guestName: "Sophie Martin",
    platform: "booking_com" as ReviewPlatform,
    rating: 3.5,
    reviewText: "Location buona ma l'appartamento era un po' vecchio. Il bagno potrebbe essere rinnovato. Pulizia nella norma.",
    sentiment: "neutral" as ReviewSentiment,
    responseText: null,
    receivedAt: "2026-01-15",
  },
  {
    id: "rev-3",
    propertyId: properties[0]?.id ?? "p1",
    guestName: "James Brown",
    platform: "direct" as ReviewPlatform,
    rating: 4.5,
    reviewText: "Great stay! The apartment was clean and well-equipped. The check-in was smooth. Would recommend to anyone visiting Forlì.",
    sentiment: "positive" as ReviewSentiment,
    responseText: "Thank you James! Glad you enjoyed your stay!",
    receivedAt: "2026-01-12",
  },
  {
    id: "rev-4",
    propertyId: properties[1]?.id ?? "p2",
    guestName: "Anna Kowalski",
    platform: "airbnb" as ReviewPlatform,
    rating: 2,
    reviewText: "Deludente. L'appartamento era rumoroso di notte e il riscaldamento non funzionava bene. Esperienza pessima.",
    sentiment: "negative" as ReviewSentiment,
    responseText: null,
    receivedAt: "2026-01-10",
  },
];

const avgRating = sampleReviews.reduce((sum, r) => sum + r.rating, 0) / sampleReviews.length;
const responded = sampleReviews.filter((r) => r.responseText).length;
const negativeCount = sampleReviews.filter((r) => r.sentiment === "negative").length;

export default function ReviewsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione Recensioni</h1>
        <p className="mt-2 text-sm text-slate-500">
          Raccolta automatica recensioni, analisi sentiment, risposte template e widget reputazione.
        </p>
      </div>

      {/* Stats */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Rating medio</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{avgRating.toFixed(1)}</p>
          <p className="mt-1 text-amber-500">{getRatingStars(avgRating)}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Recensioni totali</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{sampleReviews.length}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Tasso di risposta</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{Math.round((responded / sampleReviews.length) * 100)}%</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">⚠ Recensioni negative</p>
          <p className="mt-2 text-3xl font-bold text-red-600">{negativeCount}</p>
          <p className="mt-1 text-xs text-red-500">Da gestire con priorità</p>
        </div>
      </section>

      {/* Reviews List */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Recensioni recenti</h2>
        {sampleReviews.map((review) => (
          <article key={review.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-slate-900">{review.guestName}</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {getPlatformLabel(review.platform)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {getPropertyName(review.propertyId)} · {review.receivedAt}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-amber-600">{review.rating.toFixed(1)}</p>
                <p className="text-xs text-amber-500">{getRatingStars(review.rating)}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                review.sentiment === "positive" ? "bg-emerald-100 text-emerald-700" :
                review.sentiment === "negative" ? "bg-red-100 text-red-700" :
                "bg-slate-100 text-slate-700"
              }`}>
                {review.sentiment === "positive" ? "😊 Positiva" : review.sentiment === "negative" ? "😞 Negativa" : "😐 Neutra"}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600">&ldquo;{review.reviewText}&rdquo;</p>

            {review.responseText ? (
              <div className="mt-3 rounded-2xl bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-emerald-700">✓ Risposta inviata</p>
                <p className="mt-1 text-sm text-emerald-600">{review.responseText}</p>
              </div>
            ) : (
              <div className="mt-3 rounded-2xl bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-700">⚠ In attesa di risposta</p>
                <p className="mt-1 text-sm text-amber-600">
                  Suggerimento: {generateResponseTemplate(review.guestName, review.sentiment, review.sentiment === "negative" ? "apologetic" : "professional").substring(0, 120)}…
                </p>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
