import { useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, LogOut } from "lucide-react";
import SEO from "@/components/SEO";
import { ToastProvider } from "@/components/Toast";
import Logo from "@/components/Logo";
import { useClientPortal } from "@/hooks/useClientPortal";
import ClientLogin from "./ClientLogin";
import DashboardView from "./DashboardView";
import PlaylistsView from "./PlaylistsView";
import ParentalView from "./ParentalView";
import PaymentView from "./PaymentView";

export type ClientView = "dashboard" | "playlists" | "parental" | "payment";

const TITLES: Record<ClientView, string> = {
  dashboard: "Gérer les playlists",
  playlists: "Playlists",
  parental: "Contrôle parental",
  payment: "Paiement",
};

function PortalInner() {
  const { dashboard, isAuthenticated, isLoading, logout } = useClientPortal();
  const [view, setView] = useState<ClientView>("dashboard");

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0B0D]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-[#C8AA6E]" />
      </div>
    );
  }

  if (!isAuthenticated || !dashboard) {
    return <ClientLogin />;
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F3]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0C0D10]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {view !== "dashboard" ? (
              <button
                type="button"
                onClick={() => setView("dashboard")}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-white/75 transition-colors hover:bg-white/[0.10] hover:text-white"
                aria-label="Retour"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <Link to="/" aria-label="Accueil Ciné Kin">
                <Logo size={28} variant="full" />
              </Link>
            )}
            <span className="rounded-md bg-[#738564]/18 border border-[#8A9E79]/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A5B796]">
              {TITLES[view]}
            </span>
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
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        {view === "dashboard" && <DashboardView dashboard={dashboard} onNavigate={setView} />}
        {view === "playlists" && <PlaylistsView />}
        {view === "parental" && <ParentalView />}
        {view === "payment" && <PaymentView mac={dashboard.mac} />}
      </main>
    </div>
  );
}

export default function ClientPortal() {
  return (
    <ToastProvider>
      <SEO title="Gérer les playlists — Ciné Kin" description="Gestion de vos playlists et de votre appareil Ciné Kin" noIndex />
      <PortalInner />
    </ToastProvider>
  );
}
