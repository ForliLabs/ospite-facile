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
  Star,
  TrendingUp,
  Users,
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
    ctaHref: "/auth/register",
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
    ctaHref: "/auth/register",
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
    ctaHref: "/auth/register",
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
        ctaLabel="Inizia gratis"
        ctaHref="/auth/register"
      />

      <main className="flex-1">
        <Hero
          title="Risparmia 10 ore a settimana nella gestione dei tuoi affitti brevi"
          subtitle="Annunci, normativa, ospiti, pulizie — tutto automatizzato in un'unica piattaforma pensata per host italiani."
          ctaLabel="Inizia gratis"
          ctaHref="/auth/register"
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

        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Scelto da host in tutta Italia</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Numeri che parlano da soli
              </h2>
            </div>

            <div className="mx-auto mt-12 grid max-w-4xl gap-8 sm:grid-cols-3">
              <div className="flex flex-col items-center rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
                <Users className="h-8 w-8 text-indigo-600" />
                <p className="mt-4 text-4xl font-bold text-slate-950">500+</p>
                <p className="mt-2 text-sm text-slate-600">Host e property manager attivi</p>
              </div>
              <div className="flex flex-col items-center rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
                <Building2 className="h-8 w-8 text-indigo-600" />
                <p className="mt-4 text-4xl font-bold text-slate-950">1.200+</p>
                <p className="mt-2 text-sm text-slate-600">Proprietà gestite ogni giorno</p>
              </div>
              <div className="flex flex-col items-center rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
                <Star className="h-8 w-8 text-indigo-600" />
                <p className="mt-4 text-4xl font-bold text-slate-950">4.8/5</p>
                <p className="mt-2 text-sm text-slate-600">Valutazione media dai nostri utenti</p>
              </div>
            </div>

            <div className="mx-auto mt-12 max-w-2xl rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                  ML
                </span>
                <div>
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    &ldquo;Da quando uso Ospite Facile ho eliminato i fogli Excel e ridotto gli errori di compliance a zero. Gestisco 8 appartamenti a Forlì come se avessi un assistente dedicato.&rdquo;
                  </p>
                  <p className="mt-3 text-sm font-semibold text-slate-900">
                    Marco L. <span className="font-normal text-slate-500">· Property manager, Forlì</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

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
