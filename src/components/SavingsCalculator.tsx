import { useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { FiTrendingDown, FiCheck, FiArrowRight } from "react-icons/fi";
import ScrollReveal from "./ScrollReveal";

const CABLE_PRICES = [
  { label: "Canal+ (France)", monthly: 45 },
  { label: "BeIN Sports", monthly: 15 },
  { label: "Netflix Premium", monthly: 18 },
  { label: "Disney+", monthly: 9 },
  { label: "Amazon Prime", monthly: 7 },
  { label: "Autre abonnement", monthly: 30 },
];

export default function SavingsCalculator({
  surface = "base",
}: {
  surface?: "base" | "alt";
}) {
  const [selected, setSelected] = useState<number[]>([0, 2]);
  const cineKinYearly = 70;

  const toggle = (i: number) => {
    setSelected((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
    );
  };

  const cableMonthly = selected.reduce(
    (sum, i) => sum + CABLE_PRICES[i].monthly,
    0,
  );
  const cableYearly = cableMonthly * 12;
  const savings = Math.max(0, cableYearly - cineKinYearly);
  const percentage =
    cableYearly > 0 ? Math.max(0, Math.round((savings / cableYearly) * 100)) : 0;

  return (
    <section
      className={`py-20 ${
        surface === "alt"
          ? "bg-[#101215] border-y border-white/[0.06]"
          : "bg-[#0A0B0D]"
      }`}
    >
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="text-center mb-10">
          <p className="text-[#C8AA6E] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Comparateur de budget
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-[-0.025em] mb-3">
            Comparez et estimez votre économie
          </h2>
          <p className="text-white/60 text-sm sm:text-base max-w-lg mx-auto">
            Cochez ce que vous payez actuellement chaque mois pour voir ce que vous économisez sur 12 mois avec Ciné Kin.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.05}>
          <div className="cine-card rounded-2xl p-6 sm:p-8">
            {/* Selectable current subscriptions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {CABLE_PRICES.map((option, i) => {
                const isSelected = selected.includes(i);
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => toggle(i)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all duration-200 ${
                      isSelected
                        ? "border-[#8A9E79]/55 bg-[#738564]/[0.14]"
                        : "border-white/[0.07] bg-[#0E1014] hover:border-white/[0.16]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          isSelected
                            ? "bg-[#738564] border-[#8A9E79] text-white"
                            : "border-white/25 bg-transparent"
                        }`}
                      >
                        {isSelected && <FiCheck className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span
                        className={`text-sm truncate ${
                          isSelected ? "text-white font-medium" : "text-white/70"
                        }`}
                      >
                        {option.label}
                      </span>
                    </div>
                    <span className="text-white/55 text-xs font-mono tabular-nums shrink-0 ml-3">
                      {option.monthly} $/mois
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Budget comparison summary */}
            <div className="rounded-xl bg-[#0A0B0D] border border-white/[0.07] p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center text-center sm:text-left">
                <div>
                  <div className="text-white/50 text-xs mb-1">
                    Votre budget actuel
                  </div>
                  <div className="font-display font-semibold text-2xl text-white/60 tabular-nums line-through decoration-white/30">
                    {cableYearly} $/an
                  </div>
                  <div className="text-white/40 text-[11px] tabular-nums mt-0.5">
                    soit {cableMonthly} $/mois
                  </div>
                </div>

                <div className="sm:border-l sm:border-white/[0.07] sm:pl-6">
                  <div className="text-[#C8AA6E] text-xs font-medium mb-1">
                    Ciné Kin 12 mois
                  </div>
                  <div className="font-display font-bold text-2xl text-white tabular-nums">
                    {cineKinYearly} $/an
                  </div>
                  <div className="text-white/45 text-[11px] tabular-nums mt-0.5">
                    soit 5,83 $/mois
                  </div>
                </div>

                <motion.div
                  key={savings}
                  initial={{ scale: 0.96, opacity: 0.7 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="sm:border-l sm:border-white/[0.07] sm:pl-6"
                >
                  <div className="inline-flex items-center gap-1.5 text-[#8A9E79] text-xs font-semibold mb-1">
                    <FiTrendingDown className="w-3.5 h-3.5" />
                    <span>Économie estimée</span>
                  </div>
                  <div className="font-display font-bold text-3xl text-[#9AB088] tabular-nums">
                    {savings} $/an
                  </div>
                  <div className="text-white/50 text-xs tabular-nums mt-0.5">
                    {percentage > 0 ? `${percentage}% de budget en moins` : "Sélectionnez vos abonnements"}
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-white/45 text-center sm:text-left">
                Estimation basée sur la formule 12 mois (1 écran) à 70 $.
              </p>
              <Link
                to="/commande?plan=12months&type=client"
                className="btn-gold px-5 py-2.5 rounded-xl text-xs shrink-0"
              >
                Passer à l'offre 12 mois
                <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
