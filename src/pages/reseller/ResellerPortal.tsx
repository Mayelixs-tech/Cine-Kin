import { useState } from "react";
import { Link } from "react-router";
import {
  Coins,
  History,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
} from "lucide-react";
import SEO from "@/components/SEO";
import { ToastProvider } from "@/components/Toast";
import Logo from "@/components/Logo";
import { useReseller } from "@/hooks/useReseller";
import LoginScreen from "./LoginScreen";
import DashboardTab from "./DashboardTab";
import ActivationsTab from "./ActivationsTab";
import PasswordTab from "./PasswordTab";
import CreditsTab from "./CreditsTab";

type Tab = "dashboard" | "activations" | "credits" | "password";

const TABS: { key: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { key: "activations", label: "Mes activations", icon: ListChecks },
  { key: "credits", label: "Mouvements de crédits", icon: History },
  { key: "password", label: "Mot de passe", icon: KeyRound },
];

function PortalInner() {
  const { reseller, isAuthenticated, isLoading, logout } = useReseller();
  const [tab, setTab] = useState<Tab>("dashboard");

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080A]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#E5A93C]/20 border-t-[#E5A93C]" />
      </div>
    );
  }

  if (!isAuthenticated || !reseller) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-[#08080A] text-[#F6F4EF]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0B0B0F]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="Accueil Ciné Kin">
              <Logo size={28} variant="full" />
            </Link>
            <span className="hidden sm:inline-flex rounded-md bg-[#E5A93C]/12 border border-[#E5A93C]/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E5A93C]">
              Revendeur
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#E5A93C]/30 bg-[#E5A93C]/10 px-3 py-1.5 text-sm text-[#E5A93C]">
              <Coins className="h-4 w-4" />
              <span className="font-semibold tabular-nums">{reseller.credits}</span>
              <span className="hidden text-[#E5A93C]/75 sm:inline">crédits</span>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Déconnexion"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-[#F6F4EF]/65 transition-colors hover:bg-red-500/15 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <nav className="flex gap-1 overflow-x-auto">
            {TABS.map((t) => {
              const active = t.key === tab;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    active
                      ? "border-[#E5A93C] text-[#F6F4EF]"
                      : "border-transparent text-[#F6F4EF]/55 hover:text-[#F6F4EF]/85"
                  }`}
                >
                  <t.icon className={`h-4 w-4 ${active ? "text-[#E5A93C]" : ""}`} />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === "dashboard" && <DashboardTab credits={reseller.credits} />}
        {tab === "activations" && <ActivationsTab />}
        {tab === "credits" && <CreditsTab />}
        {tab === "password" && <PasswordTab />}
      </main>
    </div>
  );
}

export default function ResellerPortal() {
  return (
    <ToastProvider>
      <SEO
        title="Espace revendeur — Ciné Kin"
        description="Portail revendeur Ciné Kin"
        noIndex
      />
      <PortalInner />
    </ToastProvider>
  );
}
