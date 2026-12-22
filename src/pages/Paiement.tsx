import { motion } from "framer-motion";
import {
  FiSmartphone,
  FiCreditCard,
  FiDollarSign,
  FiInfo,
  FiCheck,
  FiArrowLeft,
} from "react-icons/fi";
import { Link } from "react-router";
import { PAYMENT_METHODS, SITE_CONFIG } from "@/data/siteData";
import SEO from "@/components/SEO";
import ScrollReveal from "@/components/ScrollReveal";

const iconMap: Record<string, React.ElementType> = {
  FiSmartphone,
  FiCreditCard,
  FiDollarSign,
};

export default function Paiement() {
  return (
    <div className="min-h-screen bg-[#0a1628] pt-24">
      <SEO
        title="Moyens de paiement"
        description="Découvrez les moyens de paiement acceptés par Ciné Kin Premium : Mobile Money, carte bancaire et crypto."
      />

      {/* Hero */}
      <section className="relative py-16 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(90,107,78,0.08) 0%, transparent 55%)",
          }}
        />
        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <Link
              to="/commande"
              className="inline-flex items-center gap-2 text-white/65 hover:text-[#8ba26f] transition-colors text-sm mb-6"
            >
              <FiArrowLeft className="w-4 h-4" />
              Retour à la commande
            </Link>
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-white mb-4 tracking-[-0.02em]">
              Moyens de <span className="text-[#6b7c5c]">paiement</span>
            </h1>
            <p className="text-white/70 text-lg max-w-2xl mx-auto font-light">
              Choisissez le mode de paiement qui vous convient le mieux.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Payment Methods */}
      <section className="relative py-12 pb-24">
        <div className="max-w-5xl mx-auto px-6 sm:px-8">
          {/* Info message */}
          <ScrollReveal>
            <div className="rounded-2xl p-6 border border-[#5a6b4e]/25 bg-[#5a6b4e]/[0.06] mb-12">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#5a6b4e]/20 flex items-center justify-center flex-shrink-0">
                  <FiInfo className="w-5 h-5 text-[#8ba26f]" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-white mb-1">
                    Processus de paiement
                  </h2>
                  <p className="text-white/70 text-sm leading-relaxed font-light">
                    Après validation de votre commande, notre équipe vous envoie
                    les instructions de paiement détaillées via WhatsApp. Une
                    fois le paiement confirmé, votre accès est activé sous
                    quelques minutes.
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PAYMENT_METHODS.map((method, i) => {
              const Icon = iconMap[method.icon] || FiDollarSign;
              return (
                <motion.div
                  key={method.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.45 }}
                  className="p-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:border-[#5a6b4e]/40 transition-colors text-center"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#5a6b4e]/15 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-7 h-7 text-[#8ba26f]" />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-white mb-1">
                    {method.name}
                  </h3>
                  <p className="text-white/65 text-sm mb-4 font-light">
                    {method.description}
                  </p>
                  <div className="flex items-center justify-center gap-1.5 text-[#8ba26f] text-xs font-medium">
                    <FiCheck className="w-3.5 h-3.5" />
                    <span>Disponible</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Steps */}
          <ScrollReveal>
            <div className="mt-16 rounded-2xl p-8 border border-white/[0.08] bg-[#111d32]/40">
              <h2 className="font-display font-semibold text-xl text-white mb-6 text-center">
                Comment ça marche ?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {[
                  {
                    step: "1",
                    title: "Commandez",
                    desc: "Remplissez le formulaire de commande avec vos informations.",
                  },
                  {
                    step: "2",
                    title: "Recevez les instructions",
                    desc: "Notre équipe vous contacte sur WhatsApp avec les détails de paiement.",
                  },
                  {
                    step: "3",
                    title: "Accès activé",
                    desc: "Après confirmation du paiement, vos identifiants sont envoyés.",
                  },
                ].map((s) => (
                  <div key={s.step} className="text-center">
                    <div className="w-12 h-12 rounded-full bg-[#5a6b4e]/20 flex items-center justify-center mx-auto mb-3">
                      <span className="font-display font-bold text-[#8ba26f]">
                        {s.step}
                      </span>
                    </div>
                    <h3 className="font-display font-medium text-white mb-1">
                      {s.title}
                    </h3>
                    <p className="text-white/65 text-sm font-light">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Contact CTA */}
          <div className="mt-12 text-center">
            <p className="text-white/65 text-sm mb-4">
              Une question concernant le paiement ?
            </p>
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#5a6b4e] rounded-xl hover:bg-[#4d5d42] transition-all"
            >
              <FiSmartphone className="w-4 h-4" />
              Nous contacter sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
