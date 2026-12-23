import { useState } from "react";
import SEO from "@/components/SEO";
import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiCheck,
  FiTrendingUp,
  FiZap,
  FiBarChart2,
  FiHeadphones,
  FiPackage,
  FiChevronDown,
  FiArrowRight,
  FiSend,
  FiUser,
  FiMail,
  FiPhone,
  FiMessageSquare,
} from "react-icons/fi";
import { RESELLER_PLANS, RESELLER_FAQ, SITE_CONFIG } from "@/data/siteData";
import ScrollReveal from "@/components/ScrollReveal";

const advantages = [
  {
    icon: FiTrendingUp,
    title: "Marges attractives",
    desc: "Plus de 150% de marge sur chaque vente avec des tarifs dégressifs par volume.",
  },
  {
    icon: FiZap,
    title: "Activation instantanée",
    desc: "Activez les appareils MAC de vos clients en temps réel depuis votre portail.",
  },
  {
    icon: FiBarChart2,
    title: "Suivi transparent",
    desc: "Consultez votre solde de crédits, votre historique d'activations et vos mouvements.",
  },
  {
    icon: FiHeadphones,
    title: "Support prioritaire",
    desc: "Accompagnement dédié 7j/7 pour vous aider à développer votre clientèle.",
  },
  {
    icon: FiPackage,
    title: "Packs évolutifs",
    desc: "Démarrez au rythme qui vous convient et rechargez vos crédits à la demande.",
  },
];

export default function Revendeurs() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    pack: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      "Bonjour Ciné Kin Premium ! (demande revendeur)",
      formData.name && `Nom : ${formData.name}`,
      formData.email && `Email : ${formData.email}`,
      formData.phone && `Téléphone : ${formData.phone}`,
      formData.pack && `Pack souhaité : ${formData.pack}`,
      formData.message && `Message : ${formData.message}`,
    ].filter(Boolean);
    const url = `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setSubmitted(true);
  };

  return (
    <div className="bg-[#08080A]">
      <SEO
        title="Devenez Revendeur IPTV - Marge 150%+"
        description="Lancez votre business IPTV avec Ciné Kin Premium. Packs revendeur flexibles et portail dédié."
      />

      {/* Hero */}
      <section className="relative pt-12 pb-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <img
            src="/images/reseller-hero.jpg"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#08080A]/80 via-[#08080A]/85 to-[#08080A]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
              Programme Revendeur
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-[#F6F4EF] mb-5 tracking-[-0.03em]">
              Devenez partenaire <span className="text-[#E5A93C]">Ciné Kin</span>
            </h1>
            <p className="text-[#F6F4EF]/68 text-base sm:text-lg max-w-2xl mx-auto mb-8">
              Gérez vos propres clients avec un portail autonome, des activations instantanées par crédits et des marges dépassant 150%.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#packs-revendeur"
                className="btn-gold px-7 py-3.5 rounded-xl text-sm"
              >
                Voir les packs crédits
                <FiArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/revendeur"
                className="btn-obsidian px-7 py-3.5 rounded-xl text-sm"
              >
                Déjà revendeur ? Connexion portail
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Advantages */}
      <section className="relative py-20 bg-[#0E0E12] border-y border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-6 sm:px-8">
          <ScrollReveal className="mb-12">
            <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
              Avantages partenaires
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#F6F4EF] tracking-[-0.025em]">
              Tout pour développer vos ventes
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {advantages.map((adv, i) => (
              <ScrollReveal key={adv.title} delay={i * 0.05}>
                <div className="cine-card cine-card-hover rounded-2xl p-6 h-full">
                  <div className="w-10 h-10 rounded-xl bg-[#E5A93C]/12 border border-[#E5A93C]/25 flex items-center justify-center mb-4">
                    <adv.icon className="w-5 h-5 text-[#E5A93C]" />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-[#F6F4EF] mb-2">
                    {adv.title}
                  </h3>
                  <p className="text-[#F6F4EF]/62 text-sm leading-relaxed">
                    {adv.desc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Packs */}
      <section id="packs-revendeur" className="relative py-24 bg-[#08080A]">
        <div className="max-w-6xl mx-auto px-6 sm:px-8">
          <ScrollReveal className="text-center mb-14">
            <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-2">
              Tarifs grossiste
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#F6F4EF] tracking-[-0.025em]">
              Nos packs revendeur
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {RESELLER_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl p-6 flex flex-col justify-between ${
                  plan.popular
                    ? "cine-card border-[#E5A93C]/55 shadow-glow-gold"
                    : "cine-card cine-card-hover"
                }`}
              >
                <div>
                  {plan.popular && (
                    <span className="inline-block mb-3 px-2.5 py-0.5 rounded-md bg-[#E5A93C] text-[10px] font-bold text-[#08080A] uppercase tracking-wider">
                      Recommandé
                    </span>
                  )}
                  <h3 className="font-display font-semibold text-xl text-[#F6F4EF] mb-1">
                    {plan.name}
                  </h3>
                  <div className="text-[#E5A93C] text-xs font-semibold mb-5">
                    {plan.margin} de marge estimée
                  </div>

                  <div className="rounded-xl bg-[#08080A] border border-white/[0.07] py-3.5 px-4 mb-6 text-center">
                    <div className="font-display font-bold text-2xl text-[#F6F4EF] tabular-nums">
                      {plan.credits}
                    </div>
                    <div className="text-[#F6F4EF]/55 text-xs mt-0.5">codes inclus</div>
                  </div>

                  <ul className="space-y-2.5 mb-7">
                    {plan.features.map((feature, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-[#F6F4EF]/70">
                        <FiCheck className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, pack: plan.id }));
                    document
                      .getElementById("devis-form")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`w-full py-3.5 rounded-xl text-sm font-semibold transition-all ${
                    plan.popular ? "btn-gold" : "btn-obsidian"
                  }`}
                >
                  Demander ce pack
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative py-20 bg-[#0E0E12] border-y border-white/[0.06]">
        <div className="max-w-3xl mx-auto px-6 sm:px-8">
          <ScrollReveal className="text-center mb-12">
            <h2 className="font-display font-bold text-3xl text-[#F6F4EF] tracking-[-0.025em]">
              Questions revendeurs
            </h2>
          </ScrollReveal>

          <div className="space-y-2.5">
            {RESELLER_FAQ.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={item.question}
                  className={`rounded-xl border transition-colors ${
                    isOpen
                      ? "border-[#E5A93C]/35 bg-[#131318]"
                      : "border-white/[0.07] bg-[#111116]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 p-5 text-left"
                  >
                    <span className="font-display font-medium text-[#F6F4EF] text-base">
                      {item.question}
                    </span>
                    <FiChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform ${
                        isOpen ? "rotate-180 text-[#E5A93C]" : "text-[#F6F4EF]/50"
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 pb-5"
                      >
                        <p className="text-[#F6F4EF]/65 text-sm leading-relaxed">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Formulaire */}
      <section id="devis-form" className="relative py-24 bg-[#08080A]">
        <div className="max-w-2xl mx-auto px-6 sm:px-8">
          <ScrollReveal>
            <div className="cine-card rounded-2xl p-7 sm:p-10">
              {!submitted ? (
                <>
                  <div className="text-center mb-8">
                    <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#F6F4EF] mb-2 tracking-[-0.02em]">
                      Demander un pack revendeur
                    </h2>
                    <p className="text-[#F6F4EF]/62 text-sm">
                      Complétez vos informations pour être mis en relation directe sur WhatsApp.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2">
                        <FiUser className="w-3.5 h-3.5 text-[#E5A93C]" /> Nom complet
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="w-full px-4 py-3 bg-[#08080A] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#E5A93C] text-sm"
                        placeholder="Votre nom"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2">
                          <FiMail className="w-3.5 h-3.5 text-[#E5A93C]" /> Email
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, email: e.target.value }))
                          }
                          className="w-full px-4 py-3 bg-[#08080A] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#E5A93C] text-sm"
                          placeholder="votre@email.com"
                        />
                      </div>
                      <div>
                        <label className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2">
                          <FiPhone className="w-3.5 h-3.5 text-[#E5A93C]" /> WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          className="w-full px-4 py-3 bg-[#08080A] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#E5A93C] text-sm"
                          placeholder="+243 ..."
                        />
                      </div>
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2">
                        <FiPackage className="w-3.5 h-3.5 text-[#E5A93C]" /> Pack souhaité
                      </label>
                      <select
                        value={formData.pack}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, pack: e.target.value }))
                        }
                        className="w-full px-4 py-3 bg-[#08080A] border border-white/[0.12] rounded-xl text-[#F6F4EF] focus:outline-none focus:border-[#E5A93C] text-sm"
                      >
                        <option value="">Choisir un pack</option>
                        {RESELLER_PLANS.map((plan) => (
                          <option key={plan.id} value={plan.id}>
                            {plan.name} ({plan.credits} codes)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-[#F6F4EF]/70 mb-2">
                        <FiMessageSquare className="w-3.5 h-3.5 text-[#E5A93C]" /> Message (optionnel)
                      </label>
                      <textarea
                        rows={4}
                        value={formData.message}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, message: e.target.value }))
                        }
                        className="w-full px-4 py-3 bg-[#08080A] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/30 focus:outline-none focus:border-[#E5A93C] resize-none text-sm"
                        placeholder="Parlez-nous de votre projet..."
                      />
                    </div>
                    <button type="submit" className="btn-gold w-full py-4 rounded-xl text-sm">
                      <FiSend className="w-4 h-4" />
                      Envoyer ma demande sur WhatsApp
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="w-14 h-14 rounded-2xl bg-[#E5A93C]/15 border border-[#E5A93C]/30 flex items-center justify-center mx-auto mb-4">
                    <FiCheck className="w-7 h-7 text-[#E5A93C]" />
                  </div>
                  <h3 className="font-display font-bold text-2xl text-[#F6F4EF] mb-2">
                    Demande transmise
                  </h3>
                  <p className="text-[#F6F4EF]/65 text-sm mb-6">
                    L'équipe {SITE_CONFIG.name} vous répond rapidement sur WhatsApp.
                  </p>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-[#E5A93C] hover:text-[#F2C265] text-sm font-medium"
                  >
                    Retour à l'accueil
                    <FiArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
