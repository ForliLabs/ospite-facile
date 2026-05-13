import { DashboardShell } from "@/components/dashboard";
import { requireAuth } from "@/lib/auth";
import type { NavigationSection } from "@/components/dashboard";
import {
  BarChart3,
  Bell,
  BookOpen,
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
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Unplug,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";

const navigationSections: NavigationSection[] = [
  {
    titleKey: "navSection.core",
    items: [
      { labelKey: "nav.overview", href: "/dashboard", icon: <House className="h-5 w-5" /> },
      { labelKey: "nav.properties", href: "/dashboard/properties", icon: <Building2 className="h-5 w-5" /> },
      { labelKey: "nav.bookings", href: "/dashboard/bookings", icon: <BookOpen className="h-5 w-5" /> },
      { labelKey: "nav.guests", href: "/dashboard/guests", icon: <Users className="h-5 w-5" /> },
      { labelKey: "nav.calendar", href: "/dashboard/calendar-center", icon: <CalendarDays className="h-5 w-5" /> },
      { labelKey: "nav.notifications", href: "/dashboard/notifications", icon: <Bell className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.operations",
    items: [
      { labelKey: "nav.orchestrator", href: "/dashboard/lifecycle", icon: <Workflow className="h-5 w-5" /> },
      { labelKey: "nav.cleaning", href: "/dashboard/cleaning", icon: <Sparkles className="h-5 w-5" /> },
      { labelKey: "nav.maintenance", href: "/dashboard/maintenance", icon: <Wrench className="h-5 w-5" /> },
      { labelKey: "nav.inventory", href: "/dashboard/inventory", icon: <Package className="h-5 w-5" /> },
      { labelKey: "nav.communications", href: "/dashboard/communications", icon: <MessageCircleMore className="h-5 w-5" /> },
      { labelKey: "nav.smartLock", href: "/dashboard/smart-locks", icon: <Lock className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.finance",
    items: [
      { labelKey: "nav.revenue", href: "/dashboard/revenue-intelligence", icon: <BarChart3 className="h-5 w-5" /> },
      { labelKey: "nav.pricing", href: "/dashboard/pricing", icon: <TrendingUp className="h-5 w-5" /> },
      { labelKey: "nav.tax", href: "/dashboard/tax", icon: <Calculator className="h-5 w-5" /> },
      { labelKey: "nav.billing", href: "/dashboard/billing", icon: <CreditCard className="h-5 w-5" /> },
      { labelKey: "nav.ownerReports", href: "/dashboard/owner-reports", icon: <FileText className="h-5 w-5" /> },
      { labelKey: "nav.analytics", href: "/dashboard/analytics", icon: <TrendingUp className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.compliance",
    items: [
      { labelKey: "nav.compliance", href: "/dashboard/compliance", icon: <ShieldCheck className="h-5 w-5" /> },
      { labelKey: "nav.complianceEngine", href: "/dashboard/compliance-engine", icon: <Map className="h-5 w-5" /> },
      { labelKey: "nav.istat", href: "/dashboard/istat", icon: <ClipboardList className="h-5 w-5" /> },
      { labelKey: "nav.documents", href: "/dashboard/documents", icon: <ScanLine className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.distribution",
    items: [
      { labelKey: "nav.channels", href: "/dashboard/channels", icon: <Globe2 className="h-5 w-5" /> },
      { labelKey: "nav.bookingSites", href: "/dashboard/booking-sites", icon: <Globe className="h-5 w-5" /> },
      { labelKey: "nav.reviews", href: "/dashboard/reviews", icon: <Star className="h-5 w-5" /> },
      { labelKey: "nav.cohost", href: "/dashboard/cohost", icon: <Handshake className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.intelligence",
    items: [
      { labelKey: "nav.concierge", href: "/dashboard/concierge", icon: <Bot className="h-5 w-5" /> },
      { labelKey: "nav.moonshots", href: "/dashboard/moonshots", icon: <Rocket className="h-5 w-5" /> },
    ],
  },
  {
    titleKey: "navSection.system",
    items: [
      { labelKey: "nav.integrations", href: "/dashboard/integrations", icon: <Unplug className="h-5 w-5" /> },
      { labelKey: "nav.apiGateway", href: "/dashboard/api-gateway", icon: <Key className="h-5 w-5" /> },
      { labelKey: "nav.jobEngine", href: "/dashboard/jobs", icon: <Cog className="h-5 w-5" /> },
      { labelKey: "nav.adminHealth", href: "/dashboard/admin/health", icon: <Cog className="h-5 w-5" /> },
    ],
  },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <DashboardShell brand="Ospite Facile" sections={navigationSections}>
      {children}
    </DashboardShell>
  );
}
