import { useState, type FormEvent } from "react";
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
  FiMail,
  FiCreditCard,
  FiLock,
  FiAlertCircle,
  FiLoader,
} from "react-icons/fi";
import { CLIENT_PLANS, RESELLER_PLANS, SITE_CONFIG } from "@/data/siteData";
import {
  DEFAULT_USD_TO_CDF_RATE,
  convertUsdToCdf,
  findPayablePlan,
  resolveCheckoutCharge,
} from "@contracts/plans";
import { trpc } from "@/providers/trpc";
import ScrollReveal from "@/components/ScrollReveal";

const DEFAULT_CLIENT_ID =
  CLIENT_PLANS.find(p => p.popular)?.id ?? CLIENT_PLANS[0].id;
const DEFAULT_RESELLER_ID =
  RESELLER_PLANS.find(p => p.popular)?.id ?? RESELLER_PLANS[0].id;

export default function Commande() {
  const [searchParams] = useSearchParams();
  const initialType =
    searchParams.get("type") === "reseller" ? "reseller" : "client";
  const initialPlan =
    searchParams.get("plan") ||
    (initialType === "client" ? DEFAULT_CLIENT_ID : DEFAULT_RESELLER_ID);

  const [planType, setPlanType] = useState<"client" | "reseller">(initialType);
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [showCdf, setShowCdf] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  const paymentConfig = trpc.payments.config.useQuery(undefined, {
    staleTime: 60_000,
    retry: false,
  });

  const initiatePayment = trpc.payments.initiate.useMutation({
    onSuccess: data => {
      setFormError(null);
      window.location.assign(data.paymentUrl);
    },
    onError: error => {
      setFormError(
        error.message ||
          "Impossible de lancer le paiement en ligne. Réessayez ou passez par WhatsApp."
      );
    },
  });

  const plans = planType === "client" ? CLIENT_PLANS : RESELLER_PLANS;
  const selectedPlanData = plans.find(p => p.id === selectedPlan) ?? plans[0];
  const payablePlan = findPayablePlan(planType, selectedPlanData.id);
  const usdToCdfRate =
    paymentConfig.data?.usdToCdfRate ?? DEFAULT_USD_TO_CDF_RATE;
  const activeProvider =
    paymentConfig.data?.provider === "cinetpay" ? "cinetpay" : "optgateway";
  const activeCurrency =
    paymentConfig.data?.currency === "CDF" ? "CDF" : "USD";
  const checkoutCharge = payablePlan
    ? resolveCheckoutCharge(payablePlan, {
        currency: activeCurrency,
        usdToCdfRate,
        provider: activeProvider,
      })
    : null;
  const cdfAmount = payablePlan
    ? convertUsdToCdf(payablePlan.priceUsd, usdToCdfRate)
    : null;
  const isOnlinePayable = Boolean(
    payablePlan && !checkoutCharge?.exceedsMaxAmount
  );
  const onlineEnabled = paymentConfig.data?.enabled ?? true;
  const isSandboxMode = paymentConfig.data?.mode === "sandbox";

  const switchType = (next: "client" | "reseller") => {
    setPlanType(next);
    setSelectedPlan(
      next === "client" ? DEFAULT_CLIENT_ID : DEFAULT_RESELLER_ID
    );
    setFormError(null);
  };

  const fullName = `${formData.firstName} ${formData.lastName}`.trim();

  const getWhatsAppLink = () => {
    const planDetail =
      planType === "client"
        ? `${selectedPlanData.name} (${(selectedPlanData as (typeof CLIENT_PLANS)[number]).duration} · ${(selectedPlanData as (typeof CLIENT_PLANS)[number]).priceLabel})`
        : `${selectedPlanData.name} (${(selectedPlanData as (typeof RESELLER_PLANS)[number]).credits} codes · ${payablePlan?.priceLabel ?? (selectedPlanData as (typeof RESELLER_PLANS)[number]).priceLabel})`;

    const message = [
      "Bonjour Ciné Kin Premium !",
      "",
      "Je souhaite commander :",
      `- Formule : ${planDetail}`,
      `- Profil : ${planType === "client" ? "Client" : "Revendeur"}`,
      fullName ? `- Nom : ${fullName}` : "",
      formData.email ? `- Email : ${formData.email}` : "",
      formData.phone ? `- WhatsApp : ${formData.phone}` : "",
      "",
      "Merci de m'indiquer la suite pour l'activation.",
    ]
      .filter(line => line !== "")
      .join("\n");

    return `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}?text=${encodeURIComponent(message)}`;
  };

  const handleOnlinePayment = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!payablePlan) return;

    if (formData.firstName.trim().length < 2) {
      setFormError("Veuillez saisir votre prénom (au moins 2 caractères).");
      return;
    }
    if (formData.lastName.trim().length < 2) {
      setFormError("Veuillez saisir votre nom (au moins 2 caractères).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setFormError("Veuillez saisir une adresse e-mail valide pour le reçu.");
      return;
    }
    if (formData.phone.trim().length < 8) {
      setFormError(
        "Veuillez saisir votre numéro WhatsApp / Mobile Money (ex : +243830240073)."
      );
      return;
    }

    initiatePayment.mutate({
      planType,
      planId: payablePlan.id,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] pb-24">
      <SEO
        title="Commander - Abonnement IPTV Premium"
        description="Commandez et réglez votre abonnement IPTV Ciné Kin Premium en ligne via Mobile Money ou carte bancaire, ou via WhatsApp."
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
              Commande sécurisée
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#F6F4EF] mb-3 tracking-[-0.03em]">
              Finalisez votre <span className="text-[#C8AA6E]">abonnement</span>
            </h1>
            <p className="text-[#F6F4EF]/65 text-base max-w-xl mx-auto">
              Réglez directement en ligne par Mobile Money, illicocash ou carte
              bancaire, ou confirmez votre commande sur WhatsApp.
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

          <form
            onSubmit={handleOnlinePayment}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            noValidate
          >
            {/* Left column: Plans & Contact info */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="font-display font-semibold text-sm uppercase tracking-[0.14em] text-[#F6F4EF]/65 mb-3">
                  1. Choisissez votre formule
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {plans.map(plan => {
                    const isSelected = selectedPlanData.id === plan.id;
                    const planPayable = findPayablePlan(planType, plan.id);
                    const priceText =
                      planType === "client"
                        ? (plan as (typeof CLIENT_PLANS)[number]).priceLabel
                        : planPayable?.priceLabel ??
                          (plan as (typeof RESELLER_PLANS)[number]).priceLabel;

                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlan(plan.id);
                          setFormError(null);
                        }}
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
                                {(plan as (typeof CLIENT_PLANS)[number]).duration}{" "}
                                ·{" "}
                                {
                                  (plan as (typeof CLIENT_PLANS)[number])
                                    .screensLabel
                                }
                              </div>
                            ) : (
                              <div className="text-[#8A9E79] text-xs font-medium mt-1">
                                {
                                  (plan as (typeof RESELLER_PLANS)[number])
                                    .credits
                                }{" "}
                                codes inclus
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-display font-bold text-lg text-[#F6F4EF] tabular-nums">
                              {priceText}
                            </div>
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

              {/* Customer Info Form */}
              <div className="cine-card rounded-2xl p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h2 className="font-display font-semibold text-sm uppercase tracking-[0.14em] text-[#F6F4EF]/65">
                    2. Vos coordonnées
                  </h2>
                  <span className="text-[11px] text-[#F6F4EF]/45">
                    {isOnlinePayable
                      ? "Requis pour le paiement en ligne"
                      : "Optionnel pour WhatsApp"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="order-first-name"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiUser className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Prénom
                    </label>
                    <input
                      id="order-first-name"
                      type="text"
                      autoComplete="given-name"
                      required={isOnlinePayable}
                      value={formData.firstName}
                      onChange={e =>
                        setFormData(prev => ({
                          ...prev,
                          firstName: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="Ex : Patrick"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-last-name"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiUser className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Nom
                    </label>
                    <input
                      id="order-last-name"
                      type="text"
                      autoComplete="family-name"
                      required={isOnlinePayable}
                      value={formData.lastName}
                      onChange={e =>
                        setFormData(prev => ({
                          ...prev,
                          lastName: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="Ex : Mukendi"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-email"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiMail className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Adresse e-mail
                    </label>
                    <input
                      id="order-email"
                      type="email"
                      autoComplete="email"
                      required={isOnlinePayable}
                      value={formData.email}
                      onChange={e =>
                        setFormData(prev => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="vous@exemple.com"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="order-phone"
                      className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2"
                    >
                      <FiSmartphone className="w-3.5 h-3.5 text-[#C8AA6E]" />
                      Téléphone / WhatsApp
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      autoComplete="tel"
                      required={isOnlinePayable}
                      value={formData.phone}
                      onChange={e =>
                        setFormData(prev => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-3 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm"
                      placeholder="+243 830 240 073"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Sticky Order Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="cine-card rounded-2xl p-6 border-t-2 border-t-[#C8AA6E]/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C8AA6E]">
                    Récapitulatif
                  </span>
                  {isSandboxMode && isOnlinePayable && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#738564]/20 text-[#9AB088] border border-[#738564]/40">
                      Mode Sandbox
                    </span>
                  )}
                </div>

                <div className="mt-3 pb-4 border-b border-white/[0.08]">
                  <div className="flex items-baseline justify-between gap-3">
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
                    <div className="font-display font-bold text-3xl text-[#F6F4EF] tabular-nums">
                      {payablePlan
                        ? payablePlan.priceLabel
                        : (selectedPlanData as (typeof CLIENT_PLANS)[number])
                            .priceLabel}
                    </div>
                  </div>
                  {payablePlan && cdfAmount !== null && (
                    <div className="mt-3 pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#F6F4EF]/65">
                          Payable en Francs Congolais (CDF)
                        </span>
                        <button
                          type="button"
                          aria-expanded={showCdf}
                          onClick={() => setShowCdf(prev => !prev)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors shrink-0 ${
                            showCdf
                              ? "bg-[#738564]/25 border-[#8A9E79]/50 text-white"
                              : "bg-[#0A0B0D] border-[#C8AA6E]/35 text-[#DEC696] hover:border-[#C8AA6E] hover:text-white"
                          }`}
                        >
                          {showCdf ? "Masquer" : "Voir en CDF"}
                        </button>
                      </div>

                      {showCdf && (
                        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-[#738564]/[0.14] border border-[#738564]/30 px-3.5 py-2.5">
                          <div>
                            <div className="text-[11px] text-[#A5B796] font-medium">
                              Montant à payer en CDF
                            </div>
                            <div className="text-[11px] text-[#F6F4EF]/50">
                              Taux : 1 $ = {usdToCdfRate.toLocaleString("fr-FR")} CDF
                            </div>
                          </div>
                          <div className="font-display font-bold text-lg text-[#F6F4EF] tabular-nums shrink-0">
                            {cdfAmount.toLocaleString("fr-FR")} CDF
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="py-4 space-y-2.5 text-xs text-[#F6F4EF]/65 border-b border-white/[0.08] mb-5">
                  <div className="flex items-center gap-2">
                    <FiLock className="w-4 h-4 text-[#8A9E79] shrink-0" />
                    <span>
                      Paiement sécurisé en ligne (Mobile Money, illicocash &amp;
                      Carte)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiCheck className="w-4 h-4 text-[#C8AA6E] shrink-0" />
                    <span>Activation rapide dès confirmation du règlement</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FiMonitor className="w-4 h-4 text-[#C8AA6E] shrink-0" />
                    <span>Compatible Smart TV, Android, iOS, PC</span>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-400/25 text-red-200 text-xs flex items-start gap-2.5"
                  >
                    <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                    <span>{formError}</span>
                  </div>
                )}

                {isOnlinePayable ? (
                  <>
                    <button
                      type="submit"
                      disabled={initiatePayment.isPending || !onlineEnabled}
                      className="btn-gold w-full py-4 px-5 rounded-xl text-sm shadow-[0_6px_24px_rgba(200,170,110,0.22)] mb-3 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      {initiatePayment.isPending ? (
                        <>
                          <FiLoader className="w-4 h-4 animate-spin" />
                          Paiement en cours
                        </>
                      ) : (
                        <>
                          <FiCreditCard className="w-4 h-4" />
                          Payer en ligne · {payablePlan?.priceLabel}
                          <FiArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    {!onlineEnabled && (
                      <p className="text-[11px] text-[#C8AA6E]/80 text-center mb-3">
                        Passerelle en ligne en cours de finalisation — utilisez
                        WhatsApp ci-dessous.
                      </p>
                    )}

                    <a
                      href={getWhatsAppLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-obsidian w-full py-3.5 px-5 rounded-xl text-sm mb-3"
                    >
                      <FiMessageCircle className="w-4 h-4 text-[#8A9E79]" />
                      Ou commander sur WhatsApp
                    </a>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-[#F6F4EF]/60 mb-3">
                      {checkoutCharge?.exceedsMaxAmount
                        ? "Ce pack dépasse le plafond unitaire du paiement en ligne. Finalisez votre commande directement avec notre équipe sur WhatsApp."
                        : "L’essai gratuit 24h est activé directement avec notre équipe sur WhatsApp."}
                    </p>
                    <a
                      href={getWhatsAppLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold w-full py-4 px-5 rounded-xl text-sm shadow-[0_6px_24px_rgba(200,170,110,0.22)] mb-3"
                    >
                      <FiMessageCircle className="w-4 h-4" />
                      {checkoutCharge?.exceedsMaxAmount
                        ? "Finaliser ce pack sur WhatsApp"
                        : "Demander mon essai 24h sur WhatsApp"}
                      <FiArrowRight className="w-4 h-4" />
                    </a>
                  </>
                )}

                <div className="flex items-center justify-center gap-2 text-[11px] text-[#F6F4EF]/45 mb-2">
                  <FiShield className="w-3.5 h-3.5 text-[#8A9E79]" />
                  <span>
                    M-Pesa · Airtel · Orange · illicocash · Visa · Mastercard
                  </span>
                </div>

                <Link
                  to="/paiement"
                  className="w-full py-2 text-xs text-[#F6F4EF]/60 hover:text-[#C8AA6E] transition-colors flex items-center justify-center gap-1.5"
                >
                  <FiCreditCard className="w-3.5 h-3.5" />
                  Voir tous les moyens de paiement acceptés
                </Link>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
