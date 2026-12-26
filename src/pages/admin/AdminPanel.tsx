import { useState } from "react";
import { useNavigate } from "react-router";
import {
  CreditCard,
  LayoutDashboard,
  Mail,
  MonitorSmartphone,
  ShieldAlert,
  ShoppingCart,
  Store,
  Zap,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import SEO from "@/components/SEO";
import { ToastProvider } from "@/components/Toast";
import AuthLayout, { type AdminMenuItem } from "@/components/admin/AuthLayout";
import { AuthLayoutSkeleton } from "@/components/admin/AuthLayoutSkeleton";
import AdminLogin from "./AdminLogin";
import OverviewSection from "./sections/OverviewSection";
import OrdersSection from "./sections/OrdersSection";
import PaymentsSection from "./sections/PaymentsSection";
import ClientsSection from "./sections/ClientsSection";
import ActivationsSection from "./sections/ActivationsSection";
import ResellersSection from "./sections/ResellersSection";
import NewsletterSection from "./sections/NewsletterSection";

const MENU: AdminMenuItem[] = [
  { key: "overview", label: "Vue d'ensemble", icon: LayoutDashboard },
  { key: "payments", label: "Paiements", icon: CreditCard },
  { key: "orders", label: "Commandes", icon: ShoppingCart },
  { key: "clients", label: "Appareils & Licences", icon: MonitorSmartphone },
  { key: "activations", label: "Activations", icon: Zap },
  { key: "resellers", label: "Revendeurs", icon: Store },
  { key: "newsletter", label: "Newsletter", icon: Mail },
];

function AdminPanelInner() {
  const navigate = useNavigate();
  const { user, isLoading, logout } = useAuth({ redirectPath: "/admin" });
  const [section, setSection] = useState("overview");

  if (isLoading) {
    return <AuthLayoutSkeleton />;
  }

  // Not signed in → show the password-based admin login.
  if (!user) {
    return <AdminLogin />;
  }

  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <ShieldAlert className="mx-auto mb-4 h-12 w-12 text-red-400" />
          <h1 className="font-display text-2xl font-bold text-foreground">Accès refusé</h1>
          <p className="mt-2 text-muted-foreground">
            Vous devez être administrateur pour accéder à ce panneau.
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-xl bg-white px-6 py-3 text-[#0A0B0D] font-semibold transition-colors hover:bg-[#ECECE8]"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    );
  }

  const active = MENU.find((m) => m.key === section) ?? MENU[0];

  return (
    <AuthLayout
      menu={MENU}
      active={section}
      onSelect={setSection}
      user={user}
      onLogout={logout}
      title={active.label}
    >
      {section === "overview" && <OverviewSection />}
      {section === "payments" && <PaymentsSection />}
      {section === "orders" && <OrdersSection />}
      {section === "clients" && <ClientsSection />}
      {section === "activations" && <ActivationsSection />}
      {section === "resellers" && <ResellersSection />}
      {section === "newsletter" && <NewsletterSection />}
    </AuthLayout>
  );
}

export default function AdminPanel() {
  return (
    <ToastProvider>
      <SEO title="Administration — Ciné Kin Premium" description="Panneau d'administration Ciné Kin Premium" noIndex />
      <AdminPanelInner />
    </ToastProvider>
  );
}
