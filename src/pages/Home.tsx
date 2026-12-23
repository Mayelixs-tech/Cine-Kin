import { useState, lazy, Suspense } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  FiMonitor,
  FiFilm,
  FiZap,
  FiSmartphone,
  FiShield,
  FiHeadphones,
  FiChevronDown,
  FiArrowRight,
  FiUsers,
  FiTv,
  FiAirplay,
  FiTablet,
  FiCpu,
  FiCast,
  FiWifi,
  FiPlay,
} from "react-icons/fi";
import { ADVANTAGES, HOW_IT_WORKS, FAQ } from "@/data/siteData";
import ScrollReveal from "@/components/ScrollReveal";
import Gallery from "@/components/Gallery";
import HeroSection from "@/components/HeroSection";
import OffersSection from "@/components/OffersSection";
import SEO from "@/components/SEO";
import SchemaOrg from "@/components/SchemaOrg";

const TestimonialCarousel = lazy(() => import("@/components/TestimonialCarousel"));

const iconMap: Record<string, React.ElementType> = {
  FiMonitor,
  FiFilm,
  FiZap,
  FiSmartphone,
  FiShield,
  FiHeadphones,
  FiTv,
  FiAirplay,
  FiTablet,
  FiCpu,
  FiCast,
  FiWifi,
  FiUsers,
  FiPlay,
};

const featureImages = [
  "/images/feature-channels.jpg",
  "/images/feature-movies.jpg",
  "/images/feature-4k.jpg",
  "/images/feature-devices.jpg",
  "/images/feature-antifreeze.jpg",
  "/images/feature-support.jpg",
];

function AdvantagesSection() {
  return (
    <section className="relative py-24 bg-[#08080A] overflow-hidden">
      <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="mb-14">
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Pourquoi Ciné Kin
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em] mb-4 leading-tight">
            La qualité cinéma, sans compromis
          </h2>
          <p className="text-[#F6F4EF]/65 text-base max-w-xl">
            Serveurs haute disponibilité, catalogue international et assistance humaine 7j/7.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ADVANTAGES.map((adv, i) => {
            const Icon = iconMap[adv.icon] || FiMonitor;
            return (
              <ScrollReveal key={adv.title} delay={i * 0.05} direction="up" distance={20}>
                <div className="group cine-card cine-card-hover rounded-2xl overflow-hidden h-full flex flex-col">
                  <div className="h-36 overflow-hidden relative bg-[#0E0E12]">
                    <img
                      src={featureImages[i]}
                      alt={adv.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/35 to-transparent" />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="w-9 h-9 rounded-lg bg-[#E5A93C]/12 border border-[#E5A93C]/25 flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4 text-[#E5A93C]" />
                    </div>
                    <h3 className="font-display font-semibold text-lg text-[#F6F4EF] mb-2">
                      {adv.title}
                    </h3>
                    <p className="text-[#F6F4EF]/62 text-sm leading-relaxed">
                      {adv.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section className="relative py-24 bg-[#0E0E12] border-y border-white/[0.06]">
      <div className="max-w-5xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="text-center mb-16">
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Mise en route rapide
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em]">
            Prêt à regarder en 3 étapes
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-10 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-[#E5A93C]/30 to-transparent" />

          {HOW_IT_WORKS.map((step, i) => (
            <ScrollReveal key={step.step} delay={i * 0.08} direction="up" distance={20}>
              <div className="cine-card rounded-2xl p-6 text-center relative h-full">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#E5A93C]/12 border border-[#E5A93C]/30 font-mono font-bold text-base text-[#E5A93C] mb-5">
                  {String(step.step).padStart(2, "0")}
                </div>
                <h3 className="font-display font-semibold text-lg text-[#F6F4EF] mb-2">
                  {step.title}
                </h3>
                <p className="text-[#F6F4EF]/62 text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ResellerCTASection() {
  return (
    <section className="relative py-24 bg-[#0E0E12] border-y border-white/[0.06] overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <ScrollReveal>
          <div className="cine-card rounded-3xl p-8 sm:p-12 lg:p-14 relative overflow-hidden">
            <div
              className="absolute -top-24 -right-24 w-80 h-80 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle, rgba(229,169,60,0.14) 0%, transparent 65%)",
              }}
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E5A93C] mb-4">
                  <FiUsers className="w-4 h-4" />
                  <span>Programme Revendeur</span>
                </div>
                <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-[#F6F4EF] tracking-[-0.025em] leading-tight mb-4">
                  Développez votre activité avec Ciné Kin
                </h2>
                <p className="text-[#F6F4EF]/68 text-base leading-relaxed max-w-xl mb-8">
                  Profitez d'un portail revendeur dédié, d'activations instantanées
                  par crédits et de marges attractives avec un accompagnement prioritaire.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Link to="/revendeurs" className="btn-gold px-6 py-3.5 rounded-xl text-sm">
                    Voir les packs revendeurs
                    <FiArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/revendeur" className="btn-obsidian px-6 py-3.5 rounded-xl text-sm">
                    Accéder au portail revendeur
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                {[
                  { value: "150%+", label: "Marge potentielle" },
                  { value: "Instantané", label: "Activation MAC" },
                  { value: "Portail", label: "Gestion autonome" },
                  { value: "7j/7", label: "Support dédié" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-[#08080A] border border-white/[0.07] p-5"
                  >
                    <div className="font-display font-bold text-xl text-[#E5A93C]">
                      {stat.value}
                    </div>
                    <div className="text-[#F6F4EF]/60 text-xs mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  return (
    <section className="relative py-24 bg-[#08080A] overflow-hidden">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="mb-12">
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Avis clients
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em]">
            Ils regardent déjà avec Ciné Kin
          </h2>
        </ScrollReveal>

        <Suspense fallback={<div className="h-56" />}>
          <TestimonialCarousel />
        </Suspense>
      </div>
    </section>
  );
}

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const featuredFaq = FAQ.slice(0, 6);

  return (
    <section className="relative py-24 bg-[#0E0E12] border-t border-white/[0.06]">
      <div className="max-w-3xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="text-center mb-12">
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Questions fréquentes
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em]">
            Tout savoir avant de démarrer
          </h2>
        </ScrollReveal>

        <div className="space-y-2.5">
          {featuredFaq.map((item, i) => {
            const isOpen = openIndex === i;
            return (
              <div
                key={item.question}
                className={`rounded-xl border transition-colors ${
                  isOpen
                    ? "border-[#E5A93C]/35 bg-[#131318]"
                    : "border-white/[0.07] bg-[#111116] hover:border-white/[0.14]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display font-medium text-[#F6F4EF] text-base">
                    {item.question}
                  </span>
                  <FiChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#E5A93C]" : "text-[#F6F4EF]/50"
                    }`}
                  />
                </button>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="px-5 pb-5"
                  >
                    <p className="text-[#F6F4EF]/68 text-sm leading-relaxed">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center mt-8">
          <Link
            to="/faq"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E5A93C] hover:text-[#F2C265] transition-colors"
          >
            Voir toutes les questions
            <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function FinalCTASection() {
  return (
    <section className="relative py-24 bg-[#08080A] overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(229,169,60,0.09) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 max-w-3xl mx-auto px-6 sm:px-8 text-center">
        <ScrollReveal>
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-4">
            Essai immédiat
          </p>
          <h2 className="font-display font-bold text-4xl sm:text-5xl text-[#F6F4EF] mb-5 tracking-[-0.025em] leading-tight">
            Testez Ciné Kin gratuitement pendant 24h
          </h2>
          <p className="text-[#F6F4EF]/65 text-base mb-9 max-w-lg mx-auto">
            Vérifiez la qualité 4K et la fluidité sur votre propre écran avant de choisir votre abonnement.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to="/offres"
              className="btn-gold px-8 py-4 rounded-xl text-base shadow-[0_8px_28px_rgba(229,169,60,0.28)]"
            >
              Choisir mon abonnement
              <FiArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/commande?plan=trial&type=client"
              className="btn-obsidian px-8 py-4 rounded-xl text-base"
            >
              Démarrer l'essai 24h
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <SchemaOrg />
      <SEO
        title="Abonnement IPTV Premium - 15 000+ Chaînes en 4K"
        description="Ciné Kin Premium offre le meilleur service IPTV avec 15 000+ chaînes, films et séries en 4K UHD. Essai gratuit 24h. Compatible tous appareils."
      />
      <HeroSection />
      <OffersSection />
      <AdvantagesSection />
      <HowItWorksSection />
      <Gallery />
      <ResellerCTASection />
      <TestimonialsSection />
      <FAQSection />
      <FinalCTASection />
    </>
  );
}
