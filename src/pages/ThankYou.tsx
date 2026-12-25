import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { motion } from "framer-motion";
import {
  FiCheckCircle,
  FiMessageCircle,
  FiSmartphone,
  FiHome,
  FiClock,
  FiArrowRight,
  FiCopy,
  FiCheck,
  FiAlertTriangle,
  FiLoader,
  FiRefreshCw,
} from "react-icons/fi";
import SEO from "@/components/SEO";
import { SITE_CONFIG } from "@/data/siteData";
import { trpc } from "@/providers/trpc";

const TX_PATTERN = /^CKP[A-F0-9]{21}$/;

export default function ThankYou() {
  const [searchParams] = useSearchParams();
  const txParam = searchParams.get("tx")?.trim() ?? "";
  const isValidTx = TX_PATTERN.test(txParam);
  const failedHint = searchParams.get("f") === "1";
  const planParam = searchParams.get("plan") || "12months-1screen";

  const [copiedKey, setCopiedKey] = useState<"tx" | "wa" | null>(null);

  const statusQuery = trpc.payments.status.useQuery(
    { tx: txParam },
    {
      enabled: isValidTx,
      retry: 1,
      refetchInterval: query => {
        const status = query.state.data?.status;
        if (
          (status === "pending" || status === "initiated") &&
          query.state.dataUpdateCount < 15
        ) {
          return 4000;
        }
        return false;
      },
    }
  );

  const payment = statusQuery.data;
  const whatsappClean = SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "");

  const handleCopy = (value: string, key: "tx" | "wa") => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Online payment return flow (/merci?tx=CKP...)
  if (isValidTx) {
    const status = payment?.status;
    const isLoading = statusQuery.isLoading;
    const isAccepted = status === "accepted";
    const isFailed =
      status === "refused" || status === "expired" || status === "cancelled";
    const isPending = !isAccepted && !isFailed;

    const whatsappConfirmText =
      isAccepted && payment
        ? `Bonjour Ciné Kin Premium ! Je viens de régler ma commande en ligne.\n- Référence : ${payment.transactionId}\n- Formule : ${payment.planName} (${payment.priceLabel})\nMerci pour l'activation de mes accès.`
        : `Bonjour Ciné Kin Premium ! J'ai besoin d'aide concernant ma transaction en ligne ${txParam}.`;

    const whatsappHref = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(whatsappConfirmText)}`;

    return (
      <div className="min-h-screen bg-[#0A0B0D] pt-16 pb-24 flex items-center">
        <SEO
          title="Suivi de paiement - Ciné Kin Premium"
          description="Vérification en temps réel de votre règlement en ligne sur Ciné Kin Premium."
        />

        <div className="w-full max-w-2xl mx-auto px-6 sm:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-center"
          >
            {/* Status icon */}
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 border ${
                isAccepted
                  ? "bg-[#738564]/20 border-[#8A9E79]/40"
                  : isFailed
                    ? "bg-red-500/10 border-red-400/25"
                    : "bg-[#C8AA6E]/10 border-[#C8AA6E]/30"
              }`}
            >
              {isLoading ? (
                <FiLoader className="w-9 h-9 text-[#C8AA6E] animate-spin" />
              ) : isAccepted ? (
                <FiCheckCircle className="w-10 h-10 text-[#8A9E79]" />
              ) : isFailed ? (
                <FiAlertTriangle className="w-9 h-9 text-red-300" />
              ) : (
                <FiClock className="w-9 h-9 text-[#C8AA6E]" />
              )}
            </div>

            {statusQuery.isError ? (
              <>
                <h1 className="font-display font-bold text-3xl text-white mb-3">
                  Transaction <span className="text-[#C8AA6E]">introuvable</span>
                </h1>
                <p className="text-white/60 text-sm max-w-md mx-auto mb-8">
                  Nous n’avons pas retrouvé la référence{" "}
                  <span className="font-mono text-white">{txParam}</span>.
                  Contactez-nous sur WhatsApp si vous avez déjà été débité.
                </p>
              </>
            ) : isAccepted ? (
              <>
                <p className="text-[#8A9E79] text-xs font-semibold uppercase tracking-[0.2em] mb-2">
                  Paiement confirmé
                </p>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-3">
                  Merci{payment?.customerFirstName ? `, ${payment.customerFirstName}` : ""} !
                </h1>
                <p className="text-white/65 text-base max-w-md mx-auto mb-8">
                  Votre paiement a bien été vérifié auprès de notre passerelle
                  sécurisée. Envoyez votre référence sur WhatsApp pour recevoir
                  vos accès sous quelques minutes.
                </p>
              </>
            ) : isFailed ? (
              <>
                <p className="text-red-300 text-xs font-semibold uppercase tracking-[0.2em] mb-2">
                  Paiement non finalisé
                </p>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-3">
                  Transaction{" "}
                  <span className="text-[#C8AA6E]">
                    {status === "expired" ? "expirée" : "annulée"}
                  </span>
                </h1>
                <p className="text-white/65 text-base max-w-md mx-auto mb-8">
                  Le règlement n’a pas pu être confirmé. Aucun abonnement n’a
                  été activé — vous pouvez réessayer ou passer directement par
                  WhatsApp.
                </p>
              </>
            ) : (
              <>
                <p className="text-[#C8AA6E] text-xs font-semibold uppercase tracking-[0.2em] mb-2">
                  Vérification en cours
                </p>
                <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-3">
                  Confirmation du{" "}
                  <span className="text-[#C8AA6E]">paiement</span>…
                </h1>
                <p className="text-white/65 text-base max-w-md mx-auto mb-8">
                  {failedHint
                    ? "Vous avez quitté la page de paiement avant validation. Nous vérifions l'état final de votre transaction."
                    : "Nous attendons la confirmation finale de votre opérateur Mobile Money ou de votre banque."}
                </p>
              </>
            )}

            {/* Receipt summary card */}
            {payment && (
              <div className="cine-card rounded-2xl p-6 mb-8 text-left">
                <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.08]">
                  <span className="text-xs uppercase tracking-[0.16em] text-white/50">
                    Reçu de transaction
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      isAccepted
                        ? "bg-[#738564]/20 text-[#9AB088]"
                        : isFailed
                          ? "bg-red-500/15 text-red-300"
                          : "bg-[#C8AA6E]/15 text-[#C8AA6E]"
                    }`}
                  >
                    {isAccepted
                      ? "Confirmé"
                      : isFailed
                        ? "Non abouti"
                        : "En attente"}
                  </span>
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/55">Référence</dt>
                    <dd className="flex items-center gap-2 font-mono text-white">
                      <span>{payment.transactionId}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(payment.transactionId, "tx")}
                        aria-label="Copier la référence"
                        className="p-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white/60 hover:text-white transition-colors"
                      >
                        {copiedKey === "tx" ? (
                          <FiCheck className="w-3.5 h-3.5 text-[#8A9E79]" />
                        ) : (
                          <FiCopy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/55">Formule</dt>
                    <dd className="text-white font-medium">
                      {payment.planName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/55">Montant</dt>
                    <dd className="text-white font-semibold tabular-nums">
                      {payment.amount.toLocaleString("fr-FR")} {payment.currency}
                    </dd>
                  </div>
                </dl>

                {isPending && (
                  <button
                    type="button"
                    onClick={() => statusQuery.refetch()}
                    disabled={statusQuery.isFetching}
                    className="mt-5 w-full py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] text-xs text-white/75 hover:text-white hover:border-[#C8AA6E]/40 transition-colors flex items-center justify-center gap-2"
                  >
                    <FiRefreshCw
                      className={`w-3.5 h-3.5 ${statusQuery.isFetching ? "animate-spin" : ""}`}
                    />
                    Actualiser le statut
                  </button>
                )}
              </div>
            )}

            {/* Primary CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
              {isFailed ? (
                <Link
                  to={`/commande?type=${payment?.planType ?? "client"}&plan=${payment?.planId ?? "12months-1screen"}`}
                  className="btn-gold px-7 py-3.5 rounded-xl text-sm w-full sm:w-auto"
                >
                  Réessayer le paiement
                  <FiArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold px-7 py-3.5 rounded-xl text-sm w-full sm:w-auto"
                >
                  <FiMessageCircle className="w-4 h-4" />
                  {isAccepted
                    ? "Recevoir mes accès sur WhatsApp"
                    : "Contacter le support WhatsApp"}
                  <FiArrowRight className="w-4 h-4" />
                </a>
              )}

              {isFailed && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-obsidian px-7 py-3.5 rounded-xl text-sm w-full sm:w-auto"
                >
                  <FiMessageCircle className="w-4 h-4 text-[#8A9E79]" />
                  Aide sur WhatsApp
                </a>
              )}
            </div>

            {/* Secondary links */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/tutoriels"
                className="px-6 py-3 border border-white/[0.08] text-white/60 rounded-xl hover:bg-white/[0.03] hover:text-white transition-all text-sm flex items-center gap-2"
              >
                <FiSmartphone className="w-4 h-4" />
                Guides d'installation
              </Link>
              <Link
                to="/"
                className="px-6 py-3 border border-white/[0.08] text-white/60 rounded-xl hover:bg-white/[0.03] hover:text-white transition-all text-sm flex items-center gap-2"
              >
                <FiHome className="w-4 h-4" />
                Retour à l'accueil
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Fallback confirmation view (WhatsApp / direct link without tx)
  const fallbackWhatsapp = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    `Bonjour Ciné Kin Premium, j'ai passé commande (formule : ${planParam}).`
  )}`;

  return (
    <div className="min-h-screen bg-[#0A0B0D] pt-20 pb-24 flex items-center">
      <SEO
        title="Commande confirmée - Ciné Kin Premium"
        description="Votre commande a été reçue. Notre équipe vous contactera rapidement via WhatsApp."
      />

      <div className="w-full max-w-2xl mx-auto px-6 sm:px-8 py-12 text-center">
        <div className="w-20 h-20 rounded-full bg-[#738564]/16 flex items-center justify-center mx-auto mb-6">
          <FiCheckCircle className="w-10 h-10 text-[#C8AA6E]" />
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-3">
          Commande <span className="text-[#C8AA6E]">reçue</span> !
        </h1>
        <p className="text-white/60 text-base max-w-md mx-auto mb-8">
          Merci pour votre confiance. Contactez-nous sur WhatsApp pour
          finaliser l’activation de votre abonnement.
        </p>

        <div className="cine-card rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-2 justify-center mb-5">
            <div className="px-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-white font-mono text-base">
              {SITE_CONFIG.whatsappNumber}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(SITE_CONFIG.whatsappNumber, "wa")}
              aria-label="Copier le numéro WhatsApp"
              className="px-3 py-2.5 bg-white/[0.05] border border-white/[0.08] rounded-xl text-white/50 hover:text-white transition-colors"
            >
              {copiedKey === "wa" ? (
                <FiCheck className="w-4 h-4 text-[#8A9E79]" />
              ) : (
                <FiCopy className="w-4 h-4" />
              )}
            </button>
          </div>

          <a
            href={fallbackWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold px-8 py-4 rounded-xl text-sm inline-flex items-center gap-2"
          >
            <FiMessageCircle className="w-5 h-5" />
            Nous contacter sur WhatsApp
            <FiArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/tutoriels"
            className="px-6 py-3 border border-white/[0.08] text-white/60 rounded-xl hover:bg-white/[0.03] transition-all text-sm flex items-center gap-2"
          >
            <FiSmartphone className="w-4 h-4" />
            Guides d'installation
          </Link>
          <Link
            to="/"
            className="px-6 py-3 border border-white/[0.08] text-white/60 rounded-xl hover:bg-white/[0.03] transition-all text-sm flex items-center gap-2"
          >
            <FiHome className="w-4 h-4" />
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
