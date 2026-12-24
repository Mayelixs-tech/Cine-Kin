import { useState, lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import {
  FiCheck,
  FiWifi,
  FiMonitor,
  FiHeadphones,
  FiShield,
  FiArrowRight,
  FiZap,
} from "react-icons/fi";
import { CLIENT_PLANS, SITE_CONFIG } from "@/data/siteData";
import { DEFAULT_USD_TO_CDF_RATE, convertUsdToCdf } from "@contracts/plans";
import { trpc } from "@/providers/trpc";
import ScrollReveal from "@/components/ScrollReveal";
import SavingsCalculator from "@/components/SavingsCalculator";

const TestimonialCarousel = lazy(() => import("@/components/TestimonialCarousel"));

const BASELINE_MONTHLY = (() => {
  const oneMonth = CLIENT_PLANS.find((p) => p.months === 1);
  return oneMonth ? oneMonth.price / oneMonth.months : 0;
})();

function formatMonthly(price: number, months: number): string | null {
  if (price <= 0 || months <= 0) return null;
  const val = price / months;
  return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(".", ",");
}

function getSavings(price: number, months: number): number {
  if (price <= 0 || months <= 0 || BASELINE_MONTHLY <= 0) return 0;
  return Math.max(0, Math.round((1 - price / months / BASELINE_MONTHLY) * 100));
}

export default function Offres() {
  const [searchParams] = useSearchParams();
  const highlightPlan = searchParams.get("plan");
  const [screenFilter, setScreenFilter] = useState<"all" | 1 | 2>("all");
  const [showCdf, setShowCdf] = useState(false);

  const paymentConfig = trpc.payments.config.useQuery(undefined, {
    staleTime: 60_000,
    retry: false,
  });
  const usdToCdfRate =
    paymentConfig.data?.usdToCdfRate ?? DEFAULT_USD_TO_CDF_RATE;

  const filteredPlans = CLIENT_PLANS.filter((plan) => {
    if (screenFilter === "all") return true;
    return plan.screens === screenFilter;
  });

  return (
    <div className="bg-[#0A0B0D]">
      <SEO
        title="Nos Offres IPTV - Abonnements à partir de 10 $"
        description="Découvrez nos abonnements IPTV premium : Essai gratuit 24h, 1 mois, 3 mois, 6 mois et 12 mois (1 ou 2 écrans). 15 000+ chaînes en 4K UHD."
      />

      {/* Header */}
      <section className="relative pt-10 pb-12 overflow-hidden">
        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <p className="text-[#C8AA6E] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
              Abonnements Ciné Kin Premium
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-white mb-4 tracking-[-0.03em]">
              Choisissez votre formule 4K
            </h1>
            <p className="text-white/60 text-base sm:text-lg max-w-2xl mx-auto mb-8">
              Accès complet à plus de 15 000 chaînes et 50 000 films et séries. Sans engagement, activation rapide.
            </p>

            {/* Screen filter */}
            <div className="inline-flex items-center rounded-full bg-[#14161A] border border-white/[0.08] p-1">
              {[
                { key: "all" as const, label: "Toutes les formules" },
                { key: 1 as const, label: "1 écran" },
                { key: 2 as const, label: "2 écrans" },
              ].map((opt) => (
                <button
                  key={String(opt.key)}
                  type="button"
                  onClick={() => setScreenFilter(opt.key)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    screenFilter === opt.key
                      ? "bg-white text-[#0A0B0D] font-semibold"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* CDF payment notice + interactive toggle */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-white/60">
              <span>Tarifs en USD · Payables en Francs Congolais (CDF)</span>
              <button
                type="button"
                aria-pressed={showCdf}
                onClick={() => setShowCdf(prev => !prev)}
                className={`px-3 py-1 rounded-full font-medium border transition-colors ${
                  showCdf
                    ? "bg-[#738564]/25 border-[#8A9E79]/50 text-white"
                    : "bg-[#14161A] border-[#C8AA6E]/35 text-[#DEC696] hover:border-[#C8AA6E] hover:text-white"
                }`}
              >
                {showCdf ? "Masquer les montants CDF" : "Voir les montants en CDF"}
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Plans Grid */}
      <section className="relative pb-20">
        <div className="max-w-6xl mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPlans.map((plan, i) => {
              const monthly = formatMonthly(plan.price, plan.months);
              const savings = getSavings(plan.price, plan.months);
              const isHighlighted = highlightPlan === plan.id || plan.popular;
              const cdfEquivalent =
                plan.price > 0
                  ? convertUsdToCdf(plan.price, usdToCdfRate)
                  : null;

              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.25 }}
                  className={`relative rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 ${
                    isHighlighted
                      ? "cine-card border-[#C8AA6E]/50 shadow-glow-champagne"
                      : "cine-card cine-card-hover"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5 min-h-[24px]">
                      <span className="text-xs font-medium text-white/50">
                        {plan.duration} · {plan.screensLabel}
                      </span>
                      {plan.popular ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#C8AA6E]/15 border border-[#C8AA6E]/35 text-[10px] font-semibold text-[#DEC696] uppercase tracking-wider">
                          Populaire
                        </span>
                      ) : plan.bestDeal ? (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#738564]/20 border border-[#8A9E79]/30 text-[10px] font-semibold text-[#A5B796] uppercase tracking-wider">
                          Meilleure offre
                        </span>
                      ) : null}
                    </div>

                    <h2 className="font-display font-semibold text-xl text-white mb-2">
                      {plan.name}
                    </h2>

                    <div className="flex items-baseline gap-2.5 mb-2">
                      <span className="font-display font-bold text-4xl text-white tabular-nums">
                        {plan.priceLabel}
                      </span>
                      {monthly && (
                        <span className="text-xs text-white/55 tabular-nums">
                          ≈ {monthly} $/mois
                        </span>
                      )}
                    </div>

                    {showCdf && cdfEquivalent !== null && (
                      <div className="mb-2.5 inline-flex items-center gap-2 rounded-lg bg-[#738564]/15 border border-[#738564]/30 px-2.5 py-1 text-xs">
                        <span className="font-semibold text-white tabular-nums">
                          {cdfEquivalent.toLocaleString("fr-FR")} CDF
                        </span>
                        <span className="text-white/55">
                          (1 $ = {usdToCdfRate.toLocaleString("fr-FR")} CDF)
                        </span>
                      </div>
                    )}

                    {savings > 0 ? (
                      <div className="inline-flex items-center gap-1 text-[#9AB088] text-xs font-semibold mb-5">
                        <FiZap className="w-3.5 h-3.5" />
                        Économisez {savings}% vs mensuel
                      </div>
                    ) : (
                      <div className="text-xs text-white/45 mb-5">
                        {plan.price === 0 ? "Testez sans engagement" : "Tarif mensuel standard"}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 mb-6">
                      <div className="flex items-center gap-2 text-xs text-white/75 bg-[#0A0B0D] border border-white/[0.06] rounded-lg px-3 py-2">
                        <FiMonitor className="w-3.5 h-3.5 text-[#8A9E79] shrink-0" />
                        <span className="truncate">{plan.quality}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-white/75 bg-[#0A0B0D] border border-white/[0.06] rounded-lg px-3 py-2">
                        <FiWifi className="w-3.5 h-3.5 text-[#8A9E79] shrink-0" />
                        <span className="truncate">{plan.channels}</span>
                      </div>
                    </div>

                    <ul className="space-y-2.5 mb-7">
                      {plan.features.map((feature, j) => (
                        <li key={j} className="flex items-start gap-2.5 text-sm text-white/70">
                          <FiCheck className="w-4 h-4 text-[#9AB088] shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/commande?plan=${plan.id}&type=client`}
                    className={`w-full py-3.5 px-5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      isHighlighted ? "btn-gold" : "btn-obsidian"
                    }`}
                  >
                    {plan.price === 0 ? "Demander l'essai 24h" : "Choisir cette formule"}
                    <FiArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Budget Savings Calculator */}
      <SavingsCalculator surface="alt" />

      {/* Guarantees */}
      <section className="relative py-20 bg-[#0A0B0D]">
        <div className="max-w-6xl mx-auto px-6 sm:px-8">
          <ScrollReveal>
            <div className="cine-card rounded-2xl p-7 sm:p-10 mb-16">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#738564]/14 border border-[#8A9E79]/25 flex items-center justify-center shrink-0">
                    <FiMonitor className="w-5 h-5 text-[#9AB088]" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-white mb-1">Qualité 4K & Anti-freeze</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      Flux stables en HD, Full HD et 4K UHD compatibles Smart TV, Android, iOS et PC.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#738564]/14 border border-[#8A9E79]/25 flex items-center justify-center shrink-0">
                    <FiShield className="w-5 h-5 text-[#9AB088]" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-white mb-1">Confidentialité & VPN</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      Compatible VPN et sans engagement automatique. Vous gardez le contrôle total.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#738564]/14 border border-[#8A9E79]/25 flex items-center justify-center shrink-0">
                    <FiHeadphones className="w-5 h-5 text-[#9AB088]" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-white mb-1">Support humain réactif</h3>
                    <p className="text-white/60 text-sm leading-relaxed">
                      Accompagnement à l'installation {SITE_CONFIG.supportHours.toLowerCase()} sur WhatsApp.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Client reviews live here on /offres rather than cluttering Home */}
          <ScrollReveal className="mb-8">
            <p className="text-[#C8AA6E] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
              Avis clients
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-[-0.02em]">
              Ils utilisent déjà Ciné Kin
            </h2>
          </ScrollReveal>
          <Suspense fallback={<div className="h-52" />}>
            <TestimonialCarousel />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
