"use client";

import { useState, type ReactNode } from "react";
import { useToast } from "@/components/ui/toast";

export type BillingPlanTier = "starter" | "host" | "professional" | "agency";

interface BillingCheckoutButtonProps {
  planTier: BillingPlanTier;
  annual: boolean;
  className: string;
  children: ReactNode;
}

interface BillingPortalButtonProps {
  className: string;
  children: ReactNode;
}

export function BillingCheckoutButton({
  planTier,
  annual,
  className,
  children,
}: BillingCheckoutButtonProps) {
  const [loading, setLoading] = useState(false);
  const { pushToast } = useToast();

  async function handleClick() {
    setLoading(true);

    try {
      const origin = window.location.origin;
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planTier,
          annual,
          successUrl: `${origin}/dashboard/billing?success=true&plan=${planTier}${annual ? "&annual=true" : ""}`,
          cancelUrl: `${origin}/dashboard/billing?canceled=true&plan=${planTier}`,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.url) {
        pushToast({
          title: "Checkout non disponibile",
          description: data.error || "Riprova tra qualche istante.",
          variant: "error",
        });
        return;
      }

      window.location.assign(String(data.url));
    } catch {
      pushToast({
        title: "Errore di connessione",
        description: "Impossibile aprire il checkout in questo momento.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={loading}
      className={`${className} ${loading ? "cursor-not-allowed opacity-70" : ""}`}
    >
      {loading ? "Reindirizzamento…" : children}
    </button>
  );
}

export function BillingPortalButton({ className, children }: BillingPortalButtonProps) {
  const [loading, setLoading] = useState(false);
  const { pushToast } = useToast();

  async function handleClick() {
    setLoading(true);

    try {
      const origin = window.location.origin;
      const response = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnUrl: `${origin}/dashboard/billing`,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.url) {
        pushToast({
          title: "Portale non disponibile",
          description: data.error || "Riprova tra qualche istante.",
          variant: "error",
        });
        return;
      }

      window.location.assign(String(data.url));
    } catch {
      pushToast({
        title: "Errore di connessione",
        description: "Impossibile aprire il portale Stripe in questo momento.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={loading}
      className={`${className} ${loading ? "cursor-not-allowed opacity-70" : ""}`}
    >
      {loading ? "Reindirizzamento…" : children}
    </button>
  );
}
