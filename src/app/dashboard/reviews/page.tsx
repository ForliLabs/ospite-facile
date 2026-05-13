"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";
import {
  getPlatformLabel,
  generateResponseTemplate,
  getRatingStars,
} from "@/lib/review-manager";
import type { ReviewPlatform, ReviewSentiment } from "@/lib/review-manager";
import { properties, getPropertyName } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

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

type ReviewRow = Record<string, unknown> & {
  id: string;
  guestName: string;
  propertyName: string;
  platform: ReviewPlatform;
  platformLabel: string;
  rating: number;
  ratingLabel: string;
  sentiment: ReviewSentiment;
  sentimentLabel: string;
  reviewText: string;
  responseText: string | null;
  responseSummary: string;
  receivedAt: string;
};

const sentimentVariants: Record<ReviewSentiment, "success" | "neutral" | "error"> = {
  positive: "success",
  neutral: "neutral",
  negative: "error",
};

const sentimentLabels: Record<ReviewSentiment, string> = {
  positive: "Positiva",
  neutral: "Neutra",
  negative: "Negativa",
};

const reviewColumns: Column<ReviewRow>[] = [
  {
    key: "guestName",
    header: "Ospite",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.guestName}</p>
        <p className="mt-1 text-xs text-slate-500">{row.propertyName}</p>
      </div>
    ),
  },
  {
    key: "platformLabel",
    header: "Canale",
    sortable: true,
    render: (row) => <StatusBadge label={row.platformLabel} variant="neutral" />,
  },
  {
    key: "receivedAt",
    header: "Ricevuta il",
    sortable: true,
  },
  {
    key: "rating",
    header: "Rating",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-amber-600">{row.ratingLabel}</p>
        <p className="text-xs text-amber-500">{getRatingStars(row.rating)}</p>
      </div>
    ),
  },
  {
    key: "sentimentLabel",
    header: "Sentiment",
    sortable: true,
    render: (row) => <StatusBadge label={row.sentimentLabel} variant={sentimentVariants[row.sentiment]} dot />,
  },
  {
    key: "reviewText",
    header: "Recensione",
    render: (row) => <p className="text-xs text-slate-600">&ldquo;{row.reviewText}&rdquo;</p>,
  },
  {
    key: "responseSummary",
    header: "Risposta",
    render: (row) => (
      <div className="space-y-2">
        <StatusBadge label={row.responseText ? "Risposta inviata" : "In attesa di risposta"} variant={row.responseText ? "success" : "warning"} />
        <p className="text-xs text-slate-500">{row.responseSummary}</p>
      </div>
    ),
  },
];

export default function ReviewsPage() {
  const reviewRows: ReviewRow[] = sampleReviews.map((review) => ({
    id: review.id,
    guestName: review.guestName,
    propertyName: getPropertyName(review.propertyId),
    platform: review.platform,
    platformLabel: getPlatformLabel(review.platform),
    rating: review.rating,
    ratingLabel: review.rating.toFixed(1),
    sentiment: review.sentiment,
    sentimentLabel: sentimentLabels[review.sentiment],
    reviewText: review.reviewText,
    responseText: review.responseText,
    responseSummary:
      review.responseText ??
      `Suggerimento: ${generateResponseTemplate(review.guestName, review.sentiment, review.sentiment === "negative" ? "apologetic" : "professional").substring(0, 120)}…`,
    receivedAt: review.receivedAt,
  }));

  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione Recensioni</h1>
        <p className="mt-2 text-sm text-slate-500">
          Raccolta automatica recensioni, analisi sentiment, risposte template e widget reputazione.
        </p>
      </div>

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

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Recensioni recenti</h2>
        <div className="mt-4">
          <DataTable<ReviewRow>
            columns={reviewColumns}
            data={reviewRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca recensioni, ospiti o canali..."
          />
        </div>
      </section>
    </div>
  );
}
