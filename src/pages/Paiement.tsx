import { motion } from "framer-motion";
import {
  FiSmartphone,
  FiCreditCard,
  FiDollarSign,
  FiInfo,
  FiCheck,
  FiArrowLeft,
  FiArrowRight,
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
    <div className="min-h-screen bg-[#0A0B0D] pb-24">
      <SEO
        title="Moyens de paiement"
        description="Découvrez les moyens de paiement acceptés par Ciné Kin Premium : Mobile Money, carte bancaire et crypto."
      />

      {/* Header */}
      <section className="relative pt-10 pb-12 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(200,170,110,0.08) 0%, transparent 55%)",
          }}
        />
        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <Link
              to="/commande"
              className="inline-flex items-center gap-2 text-[#F6F4EF]/60 hover:text-[#C8AA6E] transition-colors text-sm mb-6"
            >
              <FiArrowLeft className="w-4 h-4" />
              Retour à la commande
            </Link>
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#F6F4EF] mb-4 tracking-[-0.03em]">
              Moyens de <span className="text-[#C8AA6E]">paiement</span>
            </h1>
            <p className="text-[#F6F4EF]/65 text-base sm:text-lg max-w-2xl mx-auto">
              Réglez facilement en Mobile Money, par carte bancaire ou en crypto-monnaie.
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="relative">
        <div className="max-w-5xl mx-auto px-6 sm:px-8">
          <ScrollReveal>
            <div className="rounded-2xl p-6 border border-[#C8AA6E]/25 bg-[#738564]/[0.10] mb-10">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#738564]/16 flex items-center justify-center shrink-0">
                  <FiInfo className="w-5 h-5 text-[#C8AA6E]" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-[#F6F4EF] mb-1">
                    Paiement en ligne sécurisé (USD &amp; CDF)
                  </h2>
                  <p className="text-[#F6F4EF]/70 text-sm leading-relaxed">
                    Réglez directement en ligne depuis la page Commande par
                    Mobile Money (M-Pesa, Airtel Money, Orange Money,
                    Afrimoney), illicocash ou carte bancaire Visa / Mastercard.
                    Vous pouvez également choisir un règlement accompagné sur
                    WhatsApp.
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PAYMENT_METHODS.map((method, i) => {
              const Icon = iconMap[method.icon] || FiDollarSign;
              return (
                <motion.div
                  key={method.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.35 }}
                  className="cine-card cine-card-hover p-6 rounded-2xl text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#738564]/15 border border-[#C8AA6E]/25 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-6 h-6 text-[#C8AA6E]" />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-[#F6F4EF] mb-1.5">
                    {method.name}
                  </h3>
                  <p className="text-[#F6F4EF]/62 text-sm mb-4">
                    {method.description}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-[#8A9E79] text-xs font-semibold">
                    <FiCheck className="w-3.5 h-3.5" />
                    <span>Disponible</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Steps */}
          <ScrollReveal>
            <div className="mt-12 cine-card rounded-2xl p-8">
              <h2 className="font-display font-semibold text-xl text-[#F6F4EF] mb-6 text-center">
                Comment se déroule l'activation ?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {[
                  {
                    step: "01",
                    title: "Choisissez votre offre",
                    desc: "Sélectionnez votre abonnement client ou pack revendeur sur la page Commande.",
                  },
                  {
                    step: "02",
                    title: "Réglez en ligne ou via WhatsApp",
                    desc: "Payez instantanément en ligne (Mobile Money, illicocash ou carte), ou avec notre équipe sur WhatsApp.",
                  },
                  {
                    step: "03",
                    title: "Reçu vérifié & accès rapide",
                    desc: "Votre paiement est vérifié automatiquement et vos accès sont activés sous quelques minutes.",
                  },
                ].map(s => (
                  <div key={s.step} className="text-center">
                    <div className="w-11 h-11 rounded-xl bg-[#738564]/15 border border-[#C8AA6E]/25 flex items-center justify-center mx-auto mb-3 font-mono font-bold text-sm text-[#C8AA6E]">
                      {s.step}
                    </div>
                    <h3 className="font-display font-semibold text-[#F6F4EF] mb-1">
                      {s.title}
                    </h3>
                    <p className="text-[#F6F4EF]/60 text-sm">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/commande" className="btn-gold px-7 py-3.5 rounded-xl text-sm">
              Passer commande
              <FiArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={`https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-obsidian px-7 py-3.5 rounded-xl text-sm"
            >
              <FiSmartphone className="w-4 h-4 text-[#C8AA6E]" />
              Question sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
