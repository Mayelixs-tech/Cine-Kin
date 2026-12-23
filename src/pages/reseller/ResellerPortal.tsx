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
      <div className="flex min-h-screen items-center justify-center bg-[#0A0B0D]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-[#C8AA6E]" />
      </div>
    );
  }

  if (!isAuthenticated || !reseller) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F3]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0C0D10]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="Accueil Ciné Kin">
              <Logo size={28} variant="full" />
            </Link>
            <span className="hidden sm:inline-flex rounded-md bg-[#738564]/18 border border-[#8A9E79]/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A5B796]">
              Partenaire
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#C8AA6E]/30 bg-[#C8AA6E]/10 px-3 py-1.5 text-sm text-[#DEC696]">
              <Coins className="h-4 w-4 text-[#C8AA6E]" />
              <span className="font-semibold tabular-nums">{reseller.credits}</span>
              <span className="hidden text-[#C8AA6E]/80 sm:inline">crédits</span>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Déconnexion"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-white/65 transition-colors hover:bg-red-500/15 hover:text-red-400"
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
                      ? "border-[#C8AA6E] text-white"
                      : "border-transparent text-white/55 hover:text-white/85"
                  }`}
                >
                  <t.icon className={`h-4 w-4 ${active ? "text-[#C8AA6E]" : ""}`} />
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
        title="Connexion — Ciné Kin"
        description="Connexion partenaire Ciné Kin"
        noIndex
      />
      <PortalInner />
    </ToastProvider>
  );
}
