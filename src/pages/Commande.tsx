import { useState } from "react";
import SEO from "@/components/SEO";
import { Link, useSearchParams } from "react-router";
import {
  FiCheck,
  FiMessageCircle,
  FiSmartphone,
  FiMonitor,
  FiShield,
  FiArrowRight,
  FiUser,
  FiCreditCard,
} from "react-icons/fi";
import { CLIENT_PLANS, RESELLER_PLANS, SITE_CONFIG } from "@/data/siteData";
import ScrollReveal from "@/components/ScrollReveal";

const DEFAULT_CLIENT_ID =
  CLIENT_PLANS.find((p) => p.popular)?.id ?? CLIENT_PLANS[0].id;
const DEFAULT_RESELLER_ID =
  RESELLER_PLANS.find((p) => p.popular)?.id ?? RESELLER_PLANS[0].id;

export default function Commande() {
  const [searchParams] = useSearchParams();
  const initialType =
    searchParams.get("type") === "reseller" ? "reseller" : "client";
  const initialPlan =
    searchParams.get("plan") ||
    (initialType === "client" ? DEFAULT_CLIENT_ID : DEFAULT_RESELLER_ID);

  const [planType, setPlanType] = useState<"client" | "reseller">(initialType);
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [formData, setFormData] = useState({ name: "", phone: "" });

  const plans = planType === "client" ? CLIENT_PLANS : RESELLER_PLANS;
  const selectedPlanData = plans.find((p) => p.id === selectedPlan) ?? plans[0];

  const switchType = (next: "client" | "reseller") => {
    setPlanType(next);
    setSelectedPlan(next === "client" ? DEFAULT_CLIENT_ID : DEFAULT_RESELLER_ID);
  };

  const getWhatsAppLink = () => {
    const planDetail =
      planType === "client"
        ? `${selectedPlanData.name} (${(selectedPlanData as (typeof CLIENT_PLANS)[number]).duration} · ${(selectedPlanData as (typeof CLIENT_PLANS)[number]).priceLabel})`
        : `${selectedPlanData.name} (${(selectedPlanData as (typeof RESELLER_PLANS)[number]).credits} codes)`;

    const message = [
      "Bonjour Ciné Kin Premium !",
      "",
      "Je souhaite commander :",
      `- Formule : ${planDetail}`,
      `- Profil : ${planType === "client" ? "Client" : "Revendeur"}`,
      formData.name ? `- Nom : ${formData.name}` : "",
      formData.phone ? `- WhatsApp : ${formData.phone}` : "",
      "",
      "Merci de m'indiquer la suite pour l'activation.",
    ]
      .filter((line) => line !== "")
      .join("\n");

    return `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] pb-24">
      <SEO
        title="Commander - Abonnement IPTV Premium"
        description="Commandez votre abonnement IPTV Ciné Kin Premium en quelques secondes. Activation rapide, support 7j/7."
      />

      {/* Header */}
      <section className="relative pt-10 pb-10 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(200,170,110,0.08) 0%, transparent 55%)",
          }}
        />
        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <p className="text-[#C8AA6E] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
              Commande rapide
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#F6F4EF] mb-3 tracking-[-0.03em]">
              Finalisez votre <span className="text-[#C8AA6E]">abonnement</span>
            </h1>
            <p className="text-[#F6F4EF]/65 text-base max-w-lg mx-auto">
              Sélectionnez votre formule puis confirmez sur WhatsApp. Réponse et activation en quelques minutes.
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="relative">
        <div className="max-w-5xl mx-auto px-6 sm:px-8">
          {/* Profile Toggle */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex bg-[#14161A] rounded-full p-1 border border-white/[0.08]">
              <button
                type="button"
                onClick={() => switchType("client")}
                className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
                  planType === "client"
                    ? "bg-white text-[#0A0B0D] font-semibold"
                    : "text-[#F6F4EF]/65 hover:text-[#F6F4EF]"
                }`}
              >
                Abonnement Client
              </button>
              <button
                type="button"
                onClick={() => switchType("reseller")}
                className={`px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
                  planType === "reseller"
                    ? "bg-white text-[#0A0B0D] font-semibold"
                    : "text-[#F6F4EF]/65 hover:text-[#F6F4EF]"
                }`}
              >
                Pack Revendeur
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left column: Plans & Contact info */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="font-display font-semibold text-sm uppercase tracking-[0.14em] text-[#F6F4EF]/65 mb-3">
                  1. Choisissez votre formule
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {plans.map((plan) => {
                    const isSelected = selectedPlanData.id === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        aria-pressed={isSelected}
                        className={`relative rounded-xl p-4 text-left border transition-all duration-200 ${
                          isSelected
                            ? "border-[#C8AA6E] bg-[#738564]/[0.15] shadow-[0_0_0_1px_rgba(200,170,110,0.25)]"
                            : "border-white/[0.07] bg-[#14161A] hover:border-white/[0.16]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display font-semibold text-base text-[#F6F4EF]">
                                {plan.name}
                              </h3>
                              {plan.popular && (
                                <span className="px-2 py-0.5 rounded bg-[#C8AA6E] text-[9px] font-bold text-[#0A0B0D] uppercase tracking-wider">
                                  Populaire
                                </span>
                              )}
                            </div>
                            {planType === "client" ? (
                              <div className="text-[#F6F4EF]/55 text-xs mt-1">
                                {(plan as (typeof CLIENT_PLANS)[number]).duration} ·{" "}
                                {(plan as (typeof CLIENT_PLANS)[number]).screensLabel}
                              </div>
                            ) : (
                              <div className="text-[#C8AA6E] text-xs font-medium mt-1">
                                {(plan as (typeof RESELLER_PLANS)[number]).credits} codes inclus
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            {planType === "client" && (
                              <div className="font-display font-bold text-lg text-[#F6F4EF] tabular-nums">
                                {(plan as (typeof CLIENT_PLANS)[number]).priceLabel}
                              </div>
                            )}
                            {isSelected && (
                              <span className="inline-flex mt-1 w-5 h-5 rounded-full bg-[#C8AA6E] items-center justify-center">
                                <FiCheck className="w-3 h-3 text-[#0A0B0D]" />
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Info Form */}
              <div className="cine-card rounded-2xl p-6">
                <h2 className="font-display font-semibold text-sm uppercase tracking-[0.14em] text-[#F6F4EF]/65 mb-4">
                  2. Vos coordonnées (optionnel)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="order-name"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiUser className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Votre nom
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="Prénom ou nom"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-phone"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiSmartphone className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Numéro WhatsApp
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="+243 ..."
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Sticky Order Summary (ready for online payment integration) */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="cine-card rounded-2xl p-6 border-t-2 border-t-[#C8AA6E]/70">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C8AA6E]">
                  Récapitulatif
                </span>
                <div className="flex items-baseline justify-between gap-3 mt-3 pb-4 border-b border-white/[0.08]">
                  <div>
                    <div className="font-display font-bold text-xl text-[#F6F4EF]">
                      {selectedPlanData.name}
                    </div>
                    <div className="text-xs text-[#F6F4EF]/55 mt-0.5">
                      {planType === "client"
                        ? `${(selectedPlanData as (typeof CLIENT_PLANS)[number]).duration} · ${(selectedPlanData as (typeof CLIENT_PLANS)[number]).screensLabel}`
                        : `${(selectedPlanData as (typeof RESELLER_PLANS)[number]).credits} codes revendeur`}
                    </div>
                  </div>
                  {planType === "client" && (
                    <div className="font-display font-bold text-3xl text-[#F6F4EF] tabular-nums">
                      {(selectedPlanData as (typeof CLIENT_PLANS)[number]).priceLabel}
                    </div>
                  )}
                </div>

                <div className="py-4 space-y-2.5 text-xs text-[#F6F4EF]/65 border-b border-white/[0.08] mb-5">
                  <div className="flex items-center gap-2">
                    <FiCheck className="w-4 h-4 text-[#C8AA6E] shrink-0" />
                    <span>Activation rapide en quelques minutes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiShield className="w-4 h-4 text-[#C8AA6E] shrink-0" />
                    <span>Mobile Money, carte bancaire ou crypto</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiMonitor className="w-4 h-4 text-[#C8AA6E] shrink-0" />
                    <span>Compatible Smart TV, Android, iOS, PC</span>
                  </div>
                </div>

                <a
                  href={getWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold w-full py-4 px-5 rounded-xl text-sm shadow-[0_6px_24px_rgba(200,170,110,0.24)] mb-3"
                >
                  <FiMessageCircle className="w-4 h-4" />
                  Confirmer sur WhatsApp
                  <FiArrowRight className="w-4 h-4" />
                </a>

                <Link
                  to="/paiement"
                  className="w-full py-2.5 text-xs text-[#F6F4EF]/60 hover:text-[#C8AA6E] transition-colors flex items-center justify-center gap-1.5"
                >
                  <FiCreditCard className="w-3.5 h-3.5" />
                  Voir tous les moyens de paiement acceptés
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
