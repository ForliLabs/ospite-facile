import { DashboardShell } from "@/components/dashboard";
import {
  BarChart3,
  Bell,
  Bot,
  Building2,
  Calculator,
  CalendarDays,
  ClipboardList,
  Cog,
  CreditCard,
  FileText,
  Globe,
  Globe2,
  Handshake,
  House,
  Key,
  Lock,
  Map,
  MessageCircleMore,
  Package,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Unplug,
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
  // --- Iteration 3 Features ---
  {
    label: "Integrazioni",
    href: "/dashboard/integrations",
    icon: <Unplug className="h-5 w-5" />,
  },
  {
    label: "Job Engine",
    href: "/dashboard/jobs",
    icon: <Cog className="h-5 w-5" />,
  },
  {
    label: "Notifiche",
    href: "/dashboard/notifications",
    icon: <Bell className="h-5 w-5" />,
  },
  {
    label: "Compliance Regionale",
    href: "/dashboard/compliance-engine",
    icon: <Map className="h-5 w-5" />,
  },
  {
    label: "Documenti OCR",
    href: "/dashboard/documents",
    icon: <ScanLine className="h-5 w-5" />,
  },
  {
    label: "API Gateway",
    href: "/dashboard/api-gateway",
    icon: <Key className="h-5 w-5" />,
  },
  {
    label: "Smart Lock",
    href: "/dashboard/smart-locks",
    icon: <Lock className="h-5 w-5" />,
  },
  // --- Iteration 4 Features ---
  {
    label: "Analisi Ricavi",
    href: "/dashboard/analytics",
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    label: "Salute Sistema",
    href: "/dashboard/admin/health",
    icon: <Cog className="h-5 w-5" />,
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
