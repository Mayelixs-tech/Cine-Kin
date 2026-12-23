import { useState } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiCheck,
  FiMonitor,
  FiHeadphones,
  FiShield,
  FiZap,
  FiMessageCircle,
  FiArrowRight,
} from "react-icons/fi";
import { CLIENT_PLANS, SITE_CONFIG } from "@/data/siteData";
import ScrollReveal from "@/components/ScrollReveal";

type Plan = (typeof CLIENT_PLANS)[number];

const DEFAULT_ID = CLIENT_PLANS.find((p) => p.popular)?.id ?? CLIENT_PLANS[0].id;

const BASELINE_MONTHLY = (() => {
  const oneMonth = CLIENT_PLANS.find((p) => p.months === 1);
  return oneMonth ? oneMonth.price / oneMonth.months : 0;
})();

function isTrial(p: Plan): boolean {
  return p.price === 0 || p.months <= 0;
}

function monthlyPrice(p: Plan): number | null {
  if (isTrial(p)) return null;
  return p.price / p.months;
}

function savingsPct(p: Plan): number {
  const m = monthlyPrice(p);
  if (m === null || BASELINE_MONTHLY <= 0) return 0;
  return Math.max(0, Math.round((1 - m / BASELINE_MONTHLY) * 100));
}

function formatMoney(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(".", ",");
}

function fullLabel(p: Plan): string {
  return `${p.name} · ${p.screensLabel}`;
}

function whatsappLink(p: Plan): string {
  const message = isTrial(p)
    ? `Bonjour Ciné Kin Premium ! Je souhaite démarrer l'essai gratuit 24h.`
    : `Bonjour Ciné Kin Premium ! Je souhaite commander la formule "${fullLabel(p)}" à ${p.price} $.`;
  return `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}?text=${encodeURIComponent(message)}`;
}

export default function OffersSection() {
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_ID);
  const selected = CLIENT_PLANS.find((p) => p.id === selectedId) ?? CLIENT_PLANS[0];

  const monthly = monthlyPrice(selected);
  const savings = savingsPct(selected);

  return (
    <section id="offres" className="relative py-24 bg-[#0E0E12] border-y border-white/[0.06] overflow-hidden">
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[360px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse, rgba(229,169,60,0.07) 0%, transparent 65%)",
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
              Nos formules
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em] leading-tight">
              Tarifs transparents, sans engagement
            </h2>
          </div>
          <Link
            to="/offres"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#E5A93C] hover:text-[#F2C265] transition-colors shrink-0"
          >
            Comparer toutes les formules
            <FiArrowRight className="w-4 h-4" />
          </Link>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Plan selector list */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {CLIENT_PLANS.map((p) => {
              const isActive = p.id === selectedId;
              const pct = savingsPct(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  aria-pressed={isActive}
                  className={`relative w-full text-left rounded-xl border px-5 py-4 transition-all duration-200 ${
                    isActive
                      ? "border-[#E5A93C] bg-[#E5A93C]/[0.10] shadow-[0_0_0_1px_rgba(229,169,60,0.25)]"
                      : "border-white/[0.07] bg-[#131318] hover:border-white/[0.18] hover:bg-[#17171E]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-semibold text-[#F6F4EF] text-base">
                          {p.name}
                        </span>
                        {p.popular && (
                          <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[10px] font-bold text-[#08080A] uppercase tracking-wider">
                            Populaire
                          </span>
                        )}
                        {p.bestDeal && !p.popular && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                            Économique
                          </span>
                        )}
                      </div>
                      <div className="text-[#F6F4EF]/55 text-xs mt-1">
                        {p.screensLabel} · {p.quality}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-display font-bold text-[#F6F4EF] text-lg tabular-nums">
                        {isTrial(p) ? "Gratuit" : `${p.price} $`}
                      </div>
                      {pct > 0 && (
                        <div className="text-emerald-400 text-[11px] font-semibold tabular-nums">
                          −{pct}%
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected plan detail card */}
          <div className="lg:col-span-7">
            <div className="cine-card rounded-2xl p-6 sm:p-8 h-full flex flex-col justify-between border-t-2 border-t-[#E5A93C]/70">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="flex flex-col h-full justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-6">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A93C]">
                          Formule sélectionnée
                        </span>
                        <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#F6F4EF] mt-1">
                          {selected.name}
                        </h3>
                        <p className="text-[#F6F4EF]/60 text-sm mt-0.5">
                          {selected.duration} · {selected.screensLabel}
                        </p>
                      </div>
                      {savings > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 text-xs font-semibold shrink-0">
                          <FiZap className="w-3.5 h-3.5" />
                          −{savings}%
                        </span>
                      )}
                    </div>

                    {/* Price block */}
                    <div className="flex items-baseline gap-3 pb-6 mb-6 border-b border-white/[0.07]">
                      <span className="font-display font-bold text-5xl text-[#F6F4EF] leading-none tabular-nums">
                        {isTrial(selected) ? "Gratuit" : `${selected.price} $`}
                      </span>
                      {monthly !== null && (
                        <span className="text-[#F6F4EF]/60 text-sm tabular-nums">
                          soit {formatMoney(monthly)} $ / mois
                        </span>
                      )}
                    </div>

                    {/* Feature rows */}
                    <div className="space-y-3 mb-8">
                      <DetailRow
                        icon={FiMonitor}
                        label="Écrans simultanés"
                        value={`${selected.screens} écran${selected.screens > 1 ? "s" : ""} · ${selected.quality}`}
                      />
                      <DetailRow
                        icon={FiHeadphones}
                        label="Assistance"
                        value={
                          selected.support === "Prioritaire"
                            ? "Support prioritaire 7j/7"
                            : "Support standard 7j/7"
                        }
                      />
                      <DetailRow
                        icon={FiShield}
                        label="Garantie"
                        value={
                          selected.guarantee === "Aucune"
                            ? "Essai sans engagement"
                            : `Garantie ${selected.guarantee}`
                        }
                      />
                    </div>
                  </div>

                  {/* Dual CTA ready for online checkout + WhatsApp */}
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Link
                        to={`/commande?plan=${selected.id}&type=client`}
                        className="btn-gold py-4 px-5 rounded-xl text-sm shadow-[0_6px_24px_rgba(229,169,60,0.25)]"
                      >
                        {isTrial(selected) ? "Demander l'essai 24h" : "Commander maintenant"}
                        <FiArrowRight className="w-4 h-4" />
                      </Link>
                      <a
                        href={whatsappLink(selected)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-obsidian py-4 px-5 rounded-xl text-sm"
                      >
                        <FiMessageCircle className="w-4 h-4 text-[#25D366]" />
                        Via WhatsApp
                      </a>
                    </div>
                    <p className="text-center text-[#F6F4EF]/45 text-xs mt-3.5">
                      Activation rapide · Compatible Smart TV, Android, iOS & PC
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-[#E5A93C]/10 border border-[#E5A93C]/20 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-[#E5A93C]" />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between flex-1 gap-0.5 sm:gap-3 border-b border-white/[0.06] pb-2.5 min-w-0">
        <span className="text-[#F6F4EF]/55 text-xs sm:text-sm shrink-0">{label}</span>
        <span className="flex items-center gap-1.5 text-[#F6F4EF] text-sm font-medium sm:text-right">
          <FiCheck className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
          <span>{value}</span>
        </span>
      </div>
    </div>
  );
}
