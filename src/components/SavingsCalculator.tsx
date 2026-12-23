import { useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { FiTrendingDown, FiArrowRight } from "react-icons/fi";
import ScrollReveal from "./ScrollReveal";

const CINE_KIN_YEARLY = 70;
const PRESETS = [15, 20, 35, 50, 80];

function formatDollars(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(".", ",");
}

export default function SavingsCalculator({
  surface = "base",
}: {
  surface?: "base" | "alt";
}) {
  const [monthlyInput, setMonthlyInput] = useState<string>("20");

  const parsed = Number(monthlyInput.replace(",", "."));
  const monthlySpend =
    Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 10000) : 0;
  const yearlySpend = monthlySpend * 12;
  const savings = Math.max(0, yearlySpend - CINE_KIN_YEARLY);
  const percentage =
    yearlySpend > 0
      ? Math.max(0, Math.round((savings / yearlySpend) * 100))
      : 0;
  const cineKinBarPct =
    yearlySpend > 0
      ? Math.min(100, Math.max(10, Math.round((CINE_KIN_YEARLY / yearlySpend) * 100)))
      : 100;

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
            Combien dépensez-vous par mois pour la TV ?
          </h2>
          <p className="text-white/60 text-sm sm:text-base max-w-xl mx-auto">
            Saisissez votre dépense mensuelle actuelle (câble, décodeur, streaming) pour voir instantanément ce que vous économisez sur l'année avec Ciné Kin.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.05}>
          <div className="cine-card rounded-2xl p-6 sm:p-8 border-t border-t-[#C8AA6E]/40">
            {/* Monthly spend input + presets + slider */}
            <div className="mb-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
                <label
                  htmlFor="monthly-tv-spend"
                  className="text-sm font-medium text-white/80"
                >
                  Votre dépense TV actuelle par mois
                </label>

                <div className="relative w-full sm:w-52">
                  <input
                    id="monthly-tv-spend"
                    type="number"
                    min={0}
                    max={10000}
                    step="1"
                    inputMode="decimal"
                    value={monthlyInput}
                    onChange={(e) => setMonthlyInput(e.target.value)}
                    placeholder="20"
                    className="w-full h-12 rounded-xl border border-white/[0.14] bg-[#0A0B0D] pl-4 pr-20 font-mono text-xl font-semibold text-white tabular-nums focus:outline-none focus:border-[#C8AA6E] transition-colors"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-white/50">
                    $ / mois
                  </span>
                </div>
              </div>

              {/* Synchronized range slider */}
              <input
                type="range"
                aria-label="Ajuster votre dépense mensuelle en dollars"
                min={5}
                max={150}
                step={5}
                value={Math.min(150, Math.max(5, Math.round(monthlySpend || 5)))}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full accent-[#8A9E79] cursor-pointer mb-4"
              />

              {/* Quick preset pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-white/45 mr-1">Exemples :</span>
                {PRESETS.map((amount) => {
                  const active = monthlySpend === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setMonthlyInput(String(amount))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                        active
                          ? "border-[#8A9E79]/60 bg-[#738564]/20 text-white font-semibold"
                          : "border-white/[0.08] bg-[#0E1014] text-white/60 hover:text-white hover:border-white/[0.16]"
                      }`}
                    >
                      {amount} $/mois
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-step equation: Annual spend - 70$ = Net Savings */}
            <div className="rounded-xl bg-[#0A0B0D] border border-white/[0.07] p-5 sm:p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div>
                  <div className="text-white/50 text-xs mb-1">
                    Dépensé sur 12 mois ({formatDollars(monthlySpend)} $ × 12)
                  </div>
                  <div className="font-display font-bold text-3xl text-white/70 tabular-nums line-through decoration-white/30">
                    {formatDollars(yearlySpend)} $
                  </div>
                  <div className="text-white/40 text-xs mt-1">
                    Votre budget TV actuel / an
                  </div>
                </div>

                <div className="md:border-l md:border-white/[0.07] md:pl-6">
                  <div className="text-[#C8AA6E] text-xs font-semibold mb-1">
                    Avec Ciné Kin IPTV (12 mois)
                  </div>
                  <div className="font-display font-bold text-3xl text-white tabular-nums">
                    − {CINE_KIN_YEARLY} $
                  </div>
                  <div className="text-white/45 text-xs mt-1">
                    Soit seulement 5,83 $ / mois
                  </div>
                </div>

                <motion.div
                  key={savings}
                  initial={{ scale: 0.97, opacity: 0.75 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-xl bg-[#738564]/[0.15] border border-[#8A9E79]/35 p-4"
                >
                  <div className="inline-flex items-center gap-1.5 text-[#A5B796] text-xs font-semibold mb-1">
                    <FiTrendingDown className="w-3.5 h-3.5" />
                    <span>Votre réduction annuelle</span>
                  </div>
                  {savings > 0 ? (
                    <>
                      <div className="font-display font-bold text-3xl sm:text-4xl text-white tabular-nums">
                        {formatDollars(savings)} $
                      </div>
                      <div className="text-[#A5B796] text-xs font-medium mt-1 tabular-nums">
                        d'économie par an (−{percentage}%)
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-display font-bold text-xl text-white">
                        5,83 $ / mois
                      </div>
                      <div className="text-white/65 text-xs mt-1">
                        Pour 15 000+ chaînes et 50 000+ VOD en 4K
                      </div>
                    </>
                  )}
                </motion.div>
              </div>

              {/* Visual proportion bar */}
              {savings > 0 && (
                <div className="mt-6 pt-5 border-t border-white/[0.06] space-y-2.5">
                  <div>
                    <div className="flex justify-between text-xs text-white/55 mb-1 tabular-nums">
                      <span>Votre dépense actuelle</span>
                      <span>{formatDollars(yearlySpend)} $ / an</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.10] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-white/30" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-white/80 mb-1 tabular-nums">
                      <span>Ciné Kin Premium (12 mois)</span>
                      <span className="text-[#A5B796] font-semibold">
                        {CINE_KIN_YEARLY} $ / an — vous gardez {formatDollars(savings)} $
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#738564]/20 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C8AA6E] transition-all duration-300"
                        style={{ width: `${cineKinBarPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-white/50 text-center sm:text-left">
                Calcul basé sur l'abonnement 12 mois (1 écran) à 70 $, sans engagement.
              </p>
              <Link
                to="/commande?plan=12months&type=client"
                className="btn-gold px-6 py-3 rounded-xl text-xs sm:text-sm shrink-0"
              >
                {savings > 0
                  ? `Économiser ${formatDollars(savings)} $ maintenant`
                  : "Choisir l'offre 12 mois"}
                <FiArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
