import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import CodeBlock from '@theme/CodeBlock';

const features = [
  {
    icon: '🇮🇹',
    title: 'Italian compliance, done',
    text: 'Alloggiati Web filing, CIN tracking, tassa di soggiorno, and ISTAT C/59 — submitted automatically, on time, every time.',
  },
  {
    icon: '🔁',
    title: 'Multi-channel sync',
    text: 'One calendar for Airbnb, Booking.com, VRBO and your direct site. Conflict detection prevents double bookings before they happen.',
  },
  {
    icon: '💬',
    title: 'Guest comms on autopilot',
    text: 'Trigger-based templates in IT / EN / DE / FR over email, WhatsApp and SMS — plus an AI concierge that knows your house manual.',
  },
  {
    icon: '📈',
    title: 'Pricing that earns its keep',
    text: 'A dynamic pricing engine aware of Romagna events, seasonality, lead time and local comp sets. RevPAR up, headaches down.',
  },
  {
    icon: '🧹',
    title: 'Operations without WhatsApp chaos',
    text: 'Cleaning tasks, inventory, maintenance tickets, and smart locks (Nuki, Yale, TTLock) coordinated from one dashboard.',
  },
  {
    icon: '🔌',
    title: 'Open API & webhooks',
    text: 'A typed REST API with API keys, rate limits, OpenAPI spec, and webhooks. Build on top of Ospite Facile — or migrate off freely.',
  },
];

export default function Home(): React.ReactElement {
  return (
    <Layout
      title="Ospite Facile — Italian short-term rental management"
      description="Manage Airbnb and Booking.com properties in Italy without the headache. Alloggiati Web, CIN, tassa di soggiorno and ISTAT compliance built in.">
      <header className="hero-banner">
        <span className="hero-badge">Built in Romagna · GDPR-ready</span>
        <h1 className="hero-title">
          Run your Italian rentals like the law was on your side.
        </h1>
        <p className="hero-sub">
          Ospite Facile is the host platform that handles Alloggiati Web, CIN,
          tassa di soggiorno and ISTAT — while syncing every channel, every
          message and every cleaning, from one dashboard.
        </p>

        <div className="hero-cta-row">
          <Link className="btn-primary" to="/docs/getting-started">
            Get started in 5 minutes →
          </Link>
          <Link
            className="btn-secondary"
            to="https://github.com/ForliLabs/ospite-facile">
            ★ Star on GitHub
          </Link>
        </div>

        <div className="install-block">
          <span className="prompt">$</span>
          <span>git clone https://github.com/ForliLabs/ospite-facile.git &amp;&amp; cd ospite-facile &amp;&amp; npm ci</span>
        </div>

        <div className="stats-strip">
          <div className="stat">
            <div className="num">63</div>
            <div className="lbl">Prisma models</div>
          </div>
          <div className="stat">
            <div className="num">50+</div>
            <div className="lbl">API endpoints</div>
          </div>
          <div className="stat">
            <div className="num">4</div>
            <div className="lbl">Guest languages</div>
          </div>
          <div className="stat">
            <div className="num">€19</div>
            <div className="lbl">Starts /month</div>
          </div>
        </div>
      </header>

      <section className="feature-section">
        <h2>Everything an Italian host actually needs</h2>
        <p className="lede">
          Built on a 63-model domain that mirrors the real life of a Romagna
          rental: bookings, guests, cleaners, taxes, police, accountants — all of it.
        </p>
        <div className="feature-grid">
          {features.map((f) => (
            <div className="feature-card" key={f.title}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="snippet-section">
        <div className="snippet-grid">
          <div>
            <h2>One booking. Every obligation handled.</h2>
            <p>
              When a reservation drops in, Ospite Facile orchestrates the entire
              lifecycle: filing the schedina with the Questura, computing tourist
              tax for the right municipality, scheduling cleaning, and sending the
              guest their check-in instructions in the right language.
            </p>
            <p>
              <Link className="btn-primary" to="/docs/concepts/booking-lifecycle">
                See the lifecycle →
              </Link>
            </p>
          </div>
          <CodeBlock language="typescript" title="src/lib/booking-lifecycle.ts">
{`import { bookingLifecycle } from "@/lib/booking-lifecycle";

// One call orchestrates compliance, comms and operations.
await bookingLifecycle.onBookingConfirmed({
  bookingId: "bkg_01H...",
  channel: "airbnb",
  checkIn:  "2025-08-12",
  checkOut: "2025-08-18",
  guests: [{ firstName: "Anna", lastName: "Müller", country: "DE" }],
  property: { id: "prp_01H...", municipality: "Bertinoro" },
});
// → schedina queued for Alloggiati Web
// → tassa di soggiorno computed (€2.50 × 6 nights × 1 adult)
// → check-in email scheduled in DE, 48h before arrival
// → cleaning task created for the morning of checkout
`}
          </CodeBlock>
        </div>
      </section>

      <section className="final-cta">
        <h2>Stop firefighting. Start hosting.</h2>
        <p>
          Self-host the open codebase, or wait for the hosted plan. Either way,
          the documentation gets you productive in under five minutes.
        </p>
        <div className="hero-cta-row">
          <Link className="btn-primary" to="/docs/getting-started">
            Read the Quick Start
          </Link>
          <Link className="btn-secondary" to="/docs/api/overview">
            Browse the API
          </Link>
        </div>
      </section>
    </Layout>
  );
}
