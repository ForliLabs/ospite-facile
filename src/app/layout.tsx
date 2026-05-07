import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Ospite Facile",
    template: "%s | Ospite Facile",
  },
  description:
    "Piattaforma italiana per gestire affitti brevi, compliance, ospiti, pulizie e prenotazioni dirette.",
  manifest: "/manifest.json",
  // GDPR cookie consent banner/config is available via CookieConsentBanner in @/lib/gdpr.
  other: {
    "gdpr-cookie-consent": "available-via-gdpr-module",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ospite Facile",
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white text-slate-900">
        <a
          href="#main-content"
          className="sr-only absolute left-4 top-4 z-[110] rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          Salta al contenuto principale
        </a>
        <Providers>
          <div id="main-content" className="contents">
            {children}
          </div>
        </Providers>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').catch(() => {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
