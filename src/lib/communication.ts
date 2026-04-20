// Feature 5: Automated Guest Communication Pipeline
// Trigger-based messaging with multi-language templates

export type CommunicationTrigger =
  | "booking_confirmed"
  | "pre_arrival_48h"
  | "check_in_day"
  | "mid_stay"
  | "checkout_reminder"
  | "review_request";

export type CommunicationChannel = "email" | "whatsapp" | "in_app";
export type Language = "it" | "en" | "de" | "fr";

export interface TemplateVariables {
  guestName: string;
  propertyName: string;
  propertyAddress: string;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  checkOutTime: string;
  totalAmount: string;
  numGuests: number;
  hostName: string;
  wifiPassword?: string;
  accessCode?: string;
  emergencyContact?: string;
}

export interface MessageTemplate {
  trigger: CommunicationTrigger;
  language: Language;
  subject: string;
  body: string;
}

/**
 * Interpolate template variables into a message body
 */
export function interpolateTemplate(
  template: string,
  variables: Partial<TemplateVariables>
): string {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), String(value));
  }
  return result;
}

/**
 * Get the trigger label in Italian
 */
export function getTriggerLabel(trigger: CommunicationTrigger): string {
  const labels: Record<CommunicationTrigger, string> = {
    booking_confirmed: "Conferma prenotazione",
    pre_arrival_48h: "Pre-arrivo (48h)",
    check_in_day: "Giorno del check-in",
    mid_stay: "Metà soggiorno",
    checkout_reminder: "Promemoria checkout",
    review_request: "Richiesta recensione",
  };
  return labels[trigger];
}

/**
 * Get the channel label in Italian
 */
export function getChannelLabel(channel: CommunicationChannel): string {
  const labels: Record<CommunicationChannel, string> = {
    email: "Email",
    whatsapp: "WhatsApp",
    in_app: "In-app",
  };
  return labels[channel];
}

// Default templates for all triggers × languages
export const DEFAULT_TEMPLATES: MessageTemplate[] = [
  // Italian
  {
    trigger: "booking_confirmed",
    language: "it",
    subject: "Prenotazione confermata - {{propertyName}}",
    body: `Ciao {{guestName}},

La tua prenotazione presso {{propertyName}} è confermata!

📅 Check-in: {{checkInDate}} alle {{checkInTime}}
📅 Check-out: {{checkOutDate}} alle {{checkOutTime}}
👥 Ospiti: {{numGuests}}
💰 Totale: {{totalAmount}}

📍 Indirizzo: {{propertyAddress}}

Ti invieremo le istruzioni per il check-in a ridosso del tuo arrivo.

A presto!
{{hostName}}`,
  },
  {
    trigger: "pre_arrival_48h",
    language: "it",
    subject: "Mancano 2 giorni al tuo arrivo! - {{propertyName}}",
    body: `Ciao {{guestName}},

Il tuo soggiorno a {{propertyName}} si avvicina!

Ricordati di avere con te un documento d'identità valido per la registrazione obbligatoria.

📍 Indirizzo: {{propertyAddress}}
🕐 Check-in dalle: {{checkInTime}}

Hai bisogno di qualcosa? Rispondi a questo messaggio.

{{hostName}}`,
  },
  {
    trigger: "check_in_day",
    language: "it",
    subject: "Benvenuto! Istruzioni check-in - {{propertyName}}",
    body: `Ciao {{guestName}},

Oggi è il grande giorno! Ecco le istruzioni per accedere a {{propertyName}}:

🔑 Codice accesso: {{accessCode}}
📶 WiFi: {{wifiPassword}}
📍 {{propertyAddress}}
🕐 Check-in dalle: {{checkInTime}}

📞 Contatto emergenza: {{emergencyContact}}

Buon soggiorno!
{{hostName}}`,
  },
  {
    trigger: "mid_stay",
    language: "it",
    subject: "Come va il soggiorno? - {{propertyName}}",
    body: `Ciao {{guestName}},

Spero che tu stia passando un bel soggiorno a {{propertyName}}!

Hai bisogno di qualcosa? Pulizie extra, consigli su ristoranti, indicazioni? Non esitare a scrivere.

{{hostName}}`,
  },
  {
    trigger: "checkout_reminder",
    language: "it",
    subject: "Promemoria checkout domani - {{propertyName}}",
    body: `Ciao {{guestName}},

Ti ricordo che il checkout è previsto per domani, {{checkOutDate}}, entro le {{checkOutTime}}.

Per favore:
• Lascia le chiavi sul tavolo (o chiudi con il codice)
• Chiudi tutte le finestre
• Porta fuori la spazzatura se possibile

Grazie per aver scelto {{propertyName}}!
{{hostName}}`,
  },
  {
    trigger: "review_request",
    language: "it",
    subject: "Com'è andato il soggiorno? - {{propertyName}}",
    body: `Ciao {{guestName}},

Grazie per aver soggiornato a {{propertyName}}! Spero che ti sia trovato bene.

Ti sarei grato se potessi lasciare una recensione — aiuta tantissimo altri viaggiatori a trovare il posto giusto.

A presto!
{{hostName}}`,
  },
  // English
  {
    trigger: "booking_confirmed",
    language: "en",
    subject: "Booking Confirmed - {{propertyName}}",
    body: `Hi {{guestName}},

Your booking at {{propertyName}} is confirmed!

📅 Check-in: {{checkInDate}} at {{checkInTime}}
📅 Check-out: {{checkOutDate}} at {{checkOutTime}}
👥 Guests: {{numGuests}}
💰 Total: {{totalAmount}}

📍 Address: {{propertyAddress}}

We'll send check-in instructions closer to your arrival.

See you soon!
{{hostName}}`,
  },
  {
    trigger: "pre_arrival_48h",
    language: "en",
    subject: "2 days until your stay! - {{propertyName}}",
    body: `Hi {{guestName}},

Your stay at {{propertyName}} is coming up!

Please have a valid ID ready for mandatory registration.

📍 Address: {{propertyAddress}}
🕐 Check-in from: {{checkInTime}}

Need anything? Reply to this message.

{{hostName}}`,
  },
  {
    trigger: "check_in_day",
    language: "en",
    subject: "Welcome! Check-in Instructions - {{propertyName}}",
    body: `Hi {{guestName}},

Today's the day! Here's how to access {{propertyName}}:

🔑 Access code: {{accessCode}}
📶 WiFi: {{wifiPassword}}
📍 {{propertyAddress}}
🕐 Check-in from: {{checkInTime}}

📞 Emergency contact: {{emergencyContact}}

Enjoy your stay!
{{hostName}}`,
  },
  // German
  {
    trigger: "booking_confirmed",
    language: "de",
    subject: "Buchung bestätigt - {{propertyName}}",
    body: `Hallo {{guestName}},

Ihre Buchung bei {{propertyName}} ist bestätigt!

📅 Check-in: {{checkInDate}} um {{checkInTime}}
📅 Check-out: {{checkOutDate}} um {{checkOutTime}}
👥 Gäste: {{numGuests}}
💰 Gesamt: {{totalAmount}}

📍 Adresse: {{propertyAddress}}

Wir senden Ihnen die Check-in-Anweisungen kurz vor Ihrer Ankunft.

Bis bald!
{{hostName}}`,
  },
  // French
  {
    trigger: "booking_confirmed",
    language: "fr",
    subject: "Réservation confirmée - {{propertyName}}",
    body: `Bonjour {{guestName}},

Votre réservation à {{propertyName}} est confirmée !

📅 Check-in: {{checkInDate}} à {{checkInTime}}
📅 Check-out: {{checkOutDate}} à {{checkOutTime}}
👥 Voyageurs: {{numGuests}}
💰 Total: {{totalAmount}}

📍 Adresse: {{propertyAddress}}

Nous vous enverrons les instructions d'arrivée prochainement.

À bientôt !
{{hostName}}`,
  },
];

/**
 * Determine which messages should be sent based on booking dates
 */
export function getScheduledMessages(
  checkInDate: string,
  checkOutDate: string,
  now: Date = new Date()
): { trigger: CommunicationTrigger; scheduledAt: Date }[] {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const messages: { trigger: CommunicationTrigger; scheduledAt: Date }[] = [];

  // Pre-arrival: 48 hours before check-in
  const preArrival = new Date(checkIn);
  preArrival.setHours(preArrival.getHours() - 48);
  if (preArrival > now) {
    messages.push({ trigger: "pre_arrival_48h", scheduledAt: preArrival });
  }

  // Check-in day: morning of check-in
  const checkInMorning = new Date(checkIn);
  checkInMorning.setHours(9, 0, 0, 0);
  if (checkInMorning > now) {
    messages.push({ trigger: "check_in_day", scheduledAt: checkInMorning });
  }

  // Mid-stay: halfway through the stay
  const stayDuration = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24);
  if (stayDuration >= 3) {
    const midStay = new Date(checkIn);
    midStay.setDate(midStay.getDate() + Math.floor(stayDuration / 2));
    midStay.setHours(10, 0, 0, 0);
    if (midStay > now) {
      messages.push({ trigger: "mid_stay", scheduledAt: midStay });
    }
  }

  // Checkout reminder: evening before checkout
  const checkoutReminder = new Date(checkOut);
  checkoutReminder.setDate(checkoutReminder.getDate() - 1);
  checkoutReminder.setHours(18, 0, 0, 0);
  if (checkoutReminder > now) {
    messages.push({ trigger: "checkout_reminder", scheduledAt: checkoutReminder });
  }

  // Review request: 24 hours after checkout
  const reviewRequest = new Date(checkOut);
  reviewRequest.setHours(reviewRequest.getHours() + 24);
  if (reviewRequest > now) {
    messages.push({ trigger: "review_request", scheduledAt: reviewRequest });
  }

  return messages;
}
