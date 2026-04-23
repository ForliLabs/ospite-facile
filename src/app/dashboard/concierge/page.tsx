import { ESCALATION_THRESHOLD, QUESTION_CATEGORIES } from "@/lib/ai-concierge";

// Sample conversations for demo
const sampleConversations = [
  {
    id: "conv-1",
    guestName: "Hans Müller",
    channel: "whatsapp",
    status: "active" as const,
    messages: [
      { role: "guest" as const, content: "Hallo, wo kann ich das Auto parken?", createdAt: "2026-01-20T14:30:00" },
      { role: "assistant" as const, content: "Ciao Hans! Parcheggio gratuito disponibile in strada. Zona disco dalle 8:00 alle 20:00. Se hai bisogno di ulteriori informazioni, il tuo host sarà felice di aiutarti.", confidence: 0.72, createdAt: "2026-01-20T14:30:05" },
    ],
  },
  {
    id: "conv-2",
    guestName: "Marie Dupont",
    channel: "email",
    status: "escalated" as const,
    messages: [
      { role: "guest" as const, content: "Bonjour, l'eau chaude ne marche pas dans la douche", createdAt: "2026-01-20T09:00:00" },
      { role: "assistant" as const, content: "Grazie per il messaggio, Marie! Ho inoltrato la tua richiesta al tuo host che ti risponderà al più presto.", confidence: 0.15, createdAt: "2026-01-20T09:00:03" },
      { role: "host" as const, content: "Salut Marie, je suis désolé pour le problème. J'envoie un plombier aujourd'hui à 14h.", createdAt: "2026-01-20T09:15:00" },
    ],
  },
  {
    id: "conv-3",
    guestName: "Emma Wilson",
    channel: "email",
    status: "resolved" as const,
    messages: [
      { role: "guest" as const, content: "What's the WiFi password?", createdAt: "2026-01-19T18:00:00" },
      { role: "assistant" as const, content: "Ciao Emma! La password del WiFi è indicata sul cartello vicino al router in soggiorno.", confidence: 0.92, createdAt: "2026-01-19T18:00:02" },
      { role: "guest" as const, content: "Found it, thanks!", createdAt: "2026-01-19T18:05:00" },
    ],
  },
];

const stats = {
  totalConversations: 47,
  autoResolved: 33,
  escalated: 14,
  avgResponseTime: "< 1 min",
  autoResolveRate: 70,
};

export default function ConciergePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">AI Concierge</h1>
        <p className="mt-2 text-sm text-slate-500">
          Assistente AI per rispondere automaticamente agli ospiti via email e WhatsApp con knowledge base personalizzata.
        </p>
      </div>

      {/* Stats */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Conversazioni totali</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{stats.totalConversations}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Risolte da AI</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{stats.autoResolved}</p>
          <p className="mt-2 text-sm text-emerald-600">{stats.autoResolveRate}% tasso risoluzione</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Escalate all&apos;host</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{stats.escalated}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Tempo risposta medio</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{stats.avgResponseTime}</p>
        </div>
      </section>

      {/* Knowledge Base Categories */}
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Categorie domande riconosciute</h2>
        <p className="mt-1 text-sm text-slate-500">Soglia escalation: confidence &lt; {ESCALATION_THRESHOLD}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUESTION_CATEGORIES.map((cat) => (
            <span key={cat} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
              {cat.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      </section>

      {/* Conversations */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Conversazioni recenti</h2>
        {sampleConversations.map((conv) => (
          <article key={conv.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg">
                  {conv.channel === "whatsapp" ? "📱" : "📧"}
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{conv.guestName}</h3>
                  <p className="text-xs text-slate-500">{conv.channel}</p>
                </div>
              </div>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                conv.status === "active" ? "bg-blue-100 text-blue-700" :
                conv.status === "escalated" ? "bg-amber-100 text-amber-700" :
                "bg-emerald-100 text-emerald-700"
              }`}>
                {conv.status === "active" ? "Attiva" : conv.status === "escalated" ? "Escalata" : "Risolta"}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {conv.messages.map((msg, i) => (
                <div
                  key={i}
                  className={`rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "guest" ? "bg-slate-50 text-slate-700" :
                    msg.role === "assistant" ? "bg-indigo-50 text-indigo-700" :
                    "bg-amber-50 text-amber-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">
                      {msg.role === "guest" ? "🧑 Ospite" : msg.role === "assistant" ? "🤖 AI" : "👤 Host"}
                    </span>
                    {"confidence" in msg && msg.confidence !== undefined && (
                      <span className={`text-xs ${msg.confidence >= ESCALATION_THRESHOLD ? "text-emerald-600" : "text-rose-600"}`}>
                        Confidence: {Math.round(msg.confidence * 100)}%
                      </span>
                    )}
                  </div>
                  <p className="mt-1">{msg.content}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
