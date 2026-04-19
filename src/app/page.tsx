import { FeatureCard, FeatureGrid } from "@/components/features";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Navbar } from "@/components/navbar";
import { PricingSection } from "@/components/pricing";
import {
  BadgeCheck,
  Building2,
  CalendarCheck2,
  Globe2,
  MessageCircleMore,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const features = [
  {
    title: "Multi-canale",
    description:
      "Sincronizza Airbnb, Booking.com e sito diretto con disponibilità e prezzi sempre allineati.",
    icon: <Globe2 className="h-6 w-6" />,
  },
  {
    title: "Compliance italiana",
    description:
      "CIN, Alloggiati Web, ISTAT e tassa di soggiorno gestiti con promemoria operativi.",
    icon: <ShieldCheck className="h-6 w-6" />,
  },
  {
    title: "Comunicazione ospiti",
    description:
      "Messaggi automatici pre-arrivo, check-in guidato e raccolta documenti senza inseguimenti.",
    icon: <MessageCircleMore className="h-6 w-6" />,
  },
  {
    title: "Gestione pulizie",
    description:
      "Task assegnati ai cleaner con checklist per ogni checkout e stato avanzamento in tempo reale.",
    icon: <Sparkles className="h-6 w-6" />,
  },
  {
    title: "Prezzi dinamici",
    description:
      "Tariffe intelligenti per weekend, eventi in zona e prenotazioni last minute più profittevoli.",
    icon: <TrendingUp className="h-6 w-6" />,
  },
  {
    title: "Sito prenotazioni",
    description:
      "Accetta prenotazioni dirette con pagamenti e richieste personalizzate dal tuo brand.",
    icon: <Building2 className="h-6 w-6" />,
  },
];

const pricingTiers = [
  {
    name: "Starter",
    price: "€19",
    period: "mese",
    description: "Per chi gestisce fino a 2 appartamenti e vuole automatizzare il quotidiano.",
    features: [
      "Sync annunci base",
      "Promemoria compliance",
      "Messaggi automatici essenziali",
    ],
    ctaLabel: "Inizia ora",
    ctaHref: "/dashboard",
  },
  {
    name: "Host",
    price: "€39",
    period: "mese",
    description: "Il piano più scelto da host e property manager locali in crescita.",
    features: [
      "Canali illimitati",
      "Pulizie e task team",
      "Dashboard ricavi e occupazione",
    ],
    ctaLabel: "Prova Host",
    ctaHref: "/dashboard",
    highlighted: true,
  },
  {
    name: "Professional",
    price: "€79",
    period: "mese",
    description: "Per portfolio strutturati che vogliono più margine e controllo operativo.",
    features: [
      "Prezzi dinamici avanzati",
      "Sito prenotazioni diretto",
      "Reportistica multi-proprietà",
    ],
    ctaLabel: "Parla con noi",
    ctaHref: "/dashboard",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar
        brand="Ospite Facile"
        items={[
          { label: "Funzionalità", href: "#funzionalita" },
          { label: "Prezzi", href: "#prezzi" },
          { label: "Dashboard", href: "/dashboard" },
        ]}
        ctaLabel="Apri demo"
        ctaHref="/dashboard"
      />

      <main className="flex-1">
        <Hero
          title="Gestisci i tuoi affitti brevi senza stress"
          subtitle="Annunci, normativa, ospiti, pulizie — tutto automatizzato"
          ctaLabel="Guarda la dashboard"
          ctaHref="/dashboard"
          secondaryLabel="Scopri i piani"
          secondaryHref="#prezzi"
          className="from-indigo-50 via-white to-purple-100"
        >
          <div className="mt-10 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-4 py-2 text-sm font-medium text-indigo-700 shadow-sm">
            <BadgeCheck className="h-4 w-4" />
            Pensato per host italiani, property manager e strutture extra-alberghiere.
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/70 bg-white/80 p-4 text-left shadow-sm backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Multi-canale</p>
              <p className="mt-2 text-sm text-slate-600">Disponibilità unica per Airbnb, Booking.com e sito diretto.</p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/80 p-4 text-left shadow-sm backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Check-in</p>
              <p className="mt-2 text-sm text-slate-600">Istruzioni automatiche e raccolta documenti prima dell&apos;arrivo.</p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/80 p-4 text-left shadow-sm backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Compliance</p>
              <p className="mt-2 text-sm text-slate-600">CIN, Alloggiati Web, ISTAT e tassa di soggiorno sempre sotto controllo.</p>
            </div>
          </div>
        </Hero>

        <div id="funzionalita">
          <FeatureGrid
            title="Automazioni concrete per ogni fase dell&apos;ospitalità"
            subtitle="Dalla pubblicazione dell&apos;annuncio al report amministrativo, Ospite Facile ti fa risparmiare tempo e riduce gli errori operativi."
            className="bg-white"
          >
            {features.map((feature) => (
              <FeatureCard
                key={feature.title}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
              />
            ))}
          </FeatureGrid>
        </div>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-6 rounded-3xl bg-slate-950 px-8 py-10 text-white lg:grid-cols-3">
            <div>
              <CalendarCheck2 className="h-8 w-8 text-indigo-300" />
              <h2 className="mt-4 text-xl font-semibold">Operatività giornaliera senza colli di bottiglia</h2>
              <p className="mt-2 text-sm text-slate-300">
                Dashboard immediata per check-in, checkout, pulizie e richieste ospiti da gestire oggi.
              </p>
            </div>
            <div>
              <ShieldCheck className="h-8 w-8 text-indigo-300" />
              <h2 className="mt-4 text-xl font-semibold">Normativa italiana semplificata</h2>
              <p className="mt-2 text-sm text-slate-300">
                Riduci il rischio di dimenticanze con checklist operative e stato pratiche sempre visibile.
              </p>
            </div>
            <div>
              <TrendingUp className="h-8 w-8 text-indigo-300" />
              <h2 className="mt-4 text-xl font-semibold">Più margine, meno tempo perso</h2>
              <p className="mt-2 text-sm text-slate-300">
                Analizza occupazione e ricavi per capire dove aumentare performance e prenotazioni dirette.
              </p>
            </div>
          </div>
        </section>

        <div id="prezzi">
          <PricingSection
            title="Prezzi chiari per ogni fase di crescita"
            subtitle="Scegli il piano giusto per il tuo portfolio e attiva una gestione più fluida già da questo mese."
            tiers={pricingTiers}
          />
        </div>
      </main>

      <Footer
        brand="Ospite Facile"
        tagline="La piattaforma italiana per coordinare affitti brevi, compliance e operatività senza stress."
      />
    </div>
  );
}
