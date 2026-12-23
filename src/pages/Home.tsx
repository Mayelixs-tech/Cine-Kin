import { Link } from "react-router";
import { FiArrowRight } from "react-icons/fi";
import ScrollReveal from "@/components/ScrollReveal";
import HeroSection from "@/components/HeroSection";
import OffersSection from "@/components/OffersSection";
import SavingsCalculator from "@/components/SavingsCalculator";
import SEO from "@/components/SEO";
import SchemaOrg from "@/components/SchemaOrg";

function FinalCTASection() {
  return (
    <section className="relative py-20 bg-[#101215] border-t border-white/[0.06] overflow-hidden">
      <div className="relative z-10 max-w-3xl mx-auto px-6 sm:px-8 text-center">
        <ScrollReveal>
          <p className="text-[#C8AA6E] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Essai immédiat
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-white mb-4 tracking-[-0.025em] leading-tight">
            Testez Ciné Kin gratuitement pendant 24h
          </h2>
          <p className="text-white/60 text-sm sm:text-base mb-8 max-w-lg mx-auto">
            Vérifiez la qualité 4K sur votre propre écran, ou consultez nos guides d'installation et réponses fréquentes.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link to="/offres" className="btn-gold px-7 py-3.5 rounded-xl text-sm sm:text-base">
              Choisir mon abonnement
              <FiArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/commande?plan=trial&type=client" className="btn-obsidian px-7 py-3.5 rounded-xl text-sm sm:text-base">
              Démarrer l'essai 24h
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/50">
            <Link to="/tutoriels" className="hover:text-white transition-colors">
              Guides d'installation →
            </Link>
            <Link to="/faq" className="hover:text-white transition-colors">
              Questions fréquentes →
            </Link>
            <Link to="/revendeurs" className="hover:text-white transition-colors">
              Devenir revendeur →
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
      <SavingsCalculator surface="base" />
      <FinalCTASection />
    </>
  );
}
