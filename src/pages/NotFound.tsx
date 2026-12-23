import { Link } from "react-router";
import { motion } from "framer-motion";
import { FiHome, FiArrowRight } from "react-icons/fi";
import SEO from "@/components/SEO";

export default function NotFound() {
  return (
    <div className="min-h-[80vh] bg-[#0A0B0D] flex items-center justify-center px-6 py-24">
      <SEO
        title="Page non trouvée - 404"
        description="La page que vous recherchez n'existe pas ou a été déplacée."
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-md"
      >
        <div className="relative mb-6">
          <p className="font-display font-bold text-[120px] sm:text-[150px] leading-none text-white/[0.04] select-none tabular-nums">
            404
          </p>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-display font-bold text-6xl sm:text-7xl text-[#C8AA6E] tabular-nums">
              404
            </span>
          </div>
        </div>

        <h1 className="font-display font-semibold text-2xl text-[#F6F4EF] mb-3">
          Page introuvable
        </h1>
        <p className="text-[#F6F4EF]/62 text-sm sm:text-base mb-8 leading-relaxed">
          La page que vous recherchez n'existe pas ou a été déplacée. Retournez à l'accueil ou explorez nos offres.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/" className="btn-gold w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm">
            <FiHome className="w-4 h-4" />
            Accueil
          </Link>
          <Link to="/offres" className="btn-obsidian w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm">
            Voir les offres
            <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
