import { DashboardShell } from "@/components/dashboard";
import {
  BarChart3,
  Bot,
  Building2,
  Calculator,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  Globe,
  Globe2,
  Handshake,
  House,
  MessageCircleMore,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Workflow,
  Wrench,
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
    label: "Orchestratore",
    href: "/dashboard/lifecycle",
    icon: <Workflow className="h-5 w-5" />,
  },
  {
    label: "Revenue Intelligence",
    href: "/dashboard/revenue-intelligence",
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    label: "AI Concierge",
    href: "/dashboard/concierge",
    icon: <Bot className="h-5 w-5" />,
  },
  {
    label: "Calendario",
    href: "/dashboard/calendar-center",
    icon: <CalendarDays className="h-5 w-5" />,
  },
  {
    label: "Report Proprietari",
    href: "/dashboard/owner-reports",
    icon: <FileText className="h-5 w-5" />,
  },
  {
    label: "Manutenzione",
    href: "/dashboard/maintenance",
    icon: <Wrench className="h-5 w-5" />,
  },
  {
    label: "Recensioni",
    href: "/dashboard/reviews",
    icon: <Star className="h-5 w-5" />,
  },
  {
    label: "Scorte",
    href: "/dashboard/inventory",
    icon: <Package className="h-5 w-5" />,
  },
  {
    label: "Co-Host",
    href: "/dashboard/cohost",
    icon: <Handshake className="h-5 w-5" />,
  },
  {
    label: "ISTAT",
    href: "/dashboard/istat",
    icon: <ClipboardList className="h-5 w-5" />,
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
