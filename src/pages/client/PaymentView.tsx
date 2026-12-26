import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, CreditCard, MessageCircle, ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "@/data/siteData";

const WHATSAPP_NUMBER = SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "");

const LICENSES = [
  {
    id: "12_months",
    label: "Licence 12 mois",
    price: "10 $",
    perks: ["Accès complet à Ciné Kin Player pendant 1 an", "Synchronisation illimitée de playlists", "Support standard"],
  },
  {
    id: "unlimited",
    label: "Licence Illimitée",
    price: "20 $",
    perks: ["Accès à vie sur cet appareil (adresse MAC)", "Mises à jour incluses sans renouvellement", "Support prioritaire WhatsApp"],
  },
] as const;

export default function PaymentView({ mac }: { mac?: string }) {
  const [selected, setSelected] = useState<(typeof LICENSES)[number]["id"]>("12_months");

  const chosen = LICENSES.find((l) => l.id === selected)!;
  const waMessage = encodeURIComponent(
    `Bonjour, je souhaite activer la "${chosen.label}" (${chosen.price}) pour mon appareil Ciné Kin Player${mac ? ` — MAC : ${mac.toUpperCase()}` : ""}.`,
  );
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMessage}`;

  return (
    <div className="space-y-6">
      {/* Choix de licence */}
      <div className="grid gap-4 sm:grid-cols-2">
        {LICENSES.map((l) => {
          const active = l.id === selected;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => setSelected(l.id)}
              className={`rounded-2xl border p-6 text-left transition-colors ${
                active
                  ? "border-[#C8AA6E] bg-[#738564]/15"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-lg font-semibold text-white">{l.label}</span>
                <span className="font-display text-2xl font-bold text-[#C8AA6E]">{l.price}</span>
              </div>
              <ul className="mt-4 space-y-2">
                {l.perks.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm text-white/65">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C8AA6E]" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Paiement en ligne (OPTGateway Live) + WhatsApp */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Activer ou renouveler votre accès
            </h2>
            <p className="mt-1 text-sm text-white/60">
              Paiement sécurisé en USD (M-Pesa, Airtel Money, Orange Money, Afrimoney, illicocash) ou activation directe via notre équipe WhatsApp.
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#8A9E79]/35 bg-[#738564]/16 px-3 py-1 text-xs font-medium text-[#A5B796]">
            <ShieldCheck className="h-3.5 w-3.5" />
            En ligne
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            to="/commande"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0A0B0D] transition-colors hover:bg-[#ECECE8]"
          >
            <CreditCard className="h-4 w-4" />
            Payer un abonnement en ligne
            <ArrowRight className="h-4 w-4" />
          </Link>

          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#25D366]/35 bg-[#25D366]/12 px-5 py-3 text-sm font-semibold text-[#5EE88E] transition-colors hover:bg-[#25D366]/20"
          >
            <MessageCircle className="h-4 w-4" />
            Activer la MAC sur WhatsApp
          </a>
        </div>

        {mac && (
          <p className="text-xs text-white/45">
            Adresse MAC associée à cet appareil :{" "}
            <span className="font-mono text-white/75">{mac.toUpperCase()}</span>
          </p>
        )}
      </div>
    </div>
  );
}
