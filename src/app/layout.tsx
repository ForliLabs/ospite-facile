import type { Metadata } from "next";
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
  themeColor: "#4f46e5",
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
        <Providers>{children}</Providers>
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
