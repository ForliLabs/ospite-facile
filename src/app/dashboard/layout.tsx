import { DashboardShell } from "@/components/dashboard";
import {
  Building2,
  Calculator,
  CalendarDays,
  CreditCard,
  Globe,
  Globe2,
  House,
  MessageCircleMore,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

const navigationItems = [
  {
    label: "Panoramica",
    href: "/dashboard",
    icon: <House className="h-5 w-5" />,
  },
  {
    label: "Proprietà",
    href: "/dashboard/properties",
    icon: <Building2 className="h-5 w-5" />,
  },
  {
    label: "Ospiti",
    href: "/dashboard/guests",
    icon: <Users className="h-5 w-5" />,
  },
  {
    label: "Compliance",
    href: "/dashboard/compliance",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    label: "Pulizie",
    href: "/dashboard/cleaning",
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    label: "Calendario",
    href: "/dashboard/properties",
    icon: <CalendarDays className="h-5 w-5" />,
  },
  {
    label: "Canali",
    href: "/dashboard/channels",
    icon: <Globe2 className="h-5 w-5" />,
  },
  {
    label: "Comunicazioni",
    href: "/dashboard/communications",
    icon: <MessageCircleMore className="h-5 w-5" />,
  },
  {
    label: "Tassa Soggiorno",
    href: "/dashboard/tax",
    icon: <Calculator className="h-5 w-5" />,
  },
  {
    label: "Prezzi Dinamici",
    href: "/dashboard/pricing",
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    label: "Abbonamento",
    href: "/dashboard/billing",
    icon: <CreditCard className="h-5 w-5" />,
  },
  {
    label: "Siti Prenotazione",
    href: "/dashboard/booking-sites",
    icon: <Globe className="h-5 w-5" />,
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell brand="Ospite Facile" items={navigationItems}>
      {children}
    </DashboardShell>
  );
}
