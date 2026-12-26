import { Check, ChevronRight, Copy, CreditCard, ListVideo, RefreshCw, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { licenseLabel, formatDate } from "./format";
import type { ClientView } from "./ClientPortal";

type Dashboard = {
  mac: string;
  name: string | null;
  licenseType: "12_months" | "unlimited" | null;
  status: "inactive" | "active" | "expired";
  expiresAt: Date | string | null;
  trialEndsAt?: Date | string | null;
  trialDaysRemaining?: number;
  parentalControlEnabled: boolean;
  playlistCount: number;
};

export default function DashboardView({
  dashboard,
  onNavigate,
}: {
  dashboard: Dashboard;
  onNavigate: (v: ClientView) => void;
}) {
  const [copied, setCopied] = useState(false);
  const isTrial = dashboard.status === "inactive" || dashboard.licenseType === null;
  const expired = dashboard.status === "expired";
  const trialDays = dashboard.trialDaysRemaining ?? 0;

  const statusBadge = isTrial
    ? trialDays > 0
      ? { label: `Essai · ${trialDays} j`, className: "border-[#C8AA6E]/35 bg-[#C8AA6E]/12 text-[#DEC696]" }
      : { label: "Essai expiré", className: "border-red-500/30 bg-red-500/10 text-red-400" }
    : expired
      ? { label: "Expirée", className: "border-red-500/30 bg-red-500/10 text-red-400" }
      : { label: "Active", className: "border-[#8A9E79]/40 bg-[#738564]/20 text-[#A5B796]" };

  const expiryLine = isTrial
    ? trialDays > 0 && dashboard.trialEndsAt
      ? `Essai gratuit actif jusqu'au ${formatDate(dashboard.trialEndsAt)}`
      : "Votre essai est terminé — activez votre licence pour continuer."
    : dashboard.licenseType === "unlimited" || !dashboard.expiresAt
      ? "Licence à vie · Aucune expiration"
      : `${expired ? "Expirée le" : "Active jusqu'au"} ${formatDate(dashboard.expiresAt)}`;

  const copyMac = () => {
    navigator.clipboard?.writeText(dashboard.mac.toUpperCase()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const tiles: { view: ClientView; icon: typeof ListVideo; label: string; hint: string }[] = [
    {
      view: "playlists",
      icon: ListVideo,
      label: "Playlists",
      hint: `${dashboard.playlistCount} playlist${dashboard.playlistCount > 1 ? "s" : ""}`,
    },
    {
      view: "parental",
      icon: ShieldCheck,
      label: "Contrôle parental",
      hint: dashboard.parentalControlEnabled ? "Activé (PIN 4 chiffres)" : "Non configuré",
    },
    { view: "payment", icon: CreditCard, label: "Licence & Paiement", hint: "Activer ou renouveler" },
  ];

  return (
    <div className="space-y-6">
      {/* Carte statut licence */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#C8AA6E]/12 via-[#101215] to-[#738564]/10 p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-[0.14em] text-white/50">
            Mon appareil Ciné Kin Player
          </span>
          <span className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.className}`}>
            {statusBadge.label}
          </span>
        </div>
        <div className="mt-2 font-display text-3xl font-bold text-white">
          {licenseLabel(dashboard.licenseType)}
        </div>
        <p className="mt-1 text-sm text-white/60">{expiryLine}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <button
            type="button"
            onClick={copyMac}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-xs text-white/80 transition-colors hover:border-[#C8AA6E]/40 hover:text-white"
          >
            <span>MAC : {dashboard.mac.toUpperCase()}</span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#A5B796]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#C8AA6E]" />
            )}
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs text-white/50">
            <RefreshCw className="h-3.5 w-3.5 text-[#C8AA6E]" />
            Cliquez sur « Synchroniser » dans l'app après toute modification
          </span>
        </div>
      </div>

      {/* Tuiles d'action */}
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map((t) => (
          <button
            key={t.view}
            onClick={() => onNavigate(t.view)}
            className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-left transition-colors hover:border-[#C8AA6E]/40 hover:bg-white/[0.04] sm:flex-col sm:items-start"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#738564]/16 text-[#C8AA6E]">
              <t.icon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-1 font-medium text-white">
                {t.label}
                <ChevronRight className="h-4 w-4 text-white/30 transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="text-sm text-white/50">{t.hint}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
