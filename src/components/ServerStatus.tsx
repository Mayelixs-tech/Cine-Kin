import { motion } from "framer-motion";
import { Link } from "react-router";
import {
  FiActivity,
  FiDatabase,
  FiGlobe,
  FiRefreshCw,
  FiServer,
} from "react-icons/fi";
import { usePlatformHealth } from "@/hooks/usePlatformHealth";
import { SITE_CONFIG } from "@/data/siteData";
import ScrollReveal from "./ScrollReveal";

function statusTone(status: "up" | "down" | "loading") {
  if (status === "up") {
    return { dot: "bg-emerald-400", text: "text-emerald-400", label: "Opérationnel" };
  }
  if (status === "down") {
    return { dot: "bg-amber-400", text: "text-amber-400", label: "Indisponible" };
  }
  return { dot: "bg-white/40", text: "text-white/60", label: "Vérification…" };
}

export default function ServerStatus() {
  const { health, refreshing, refresh } = usePlatformHealth();

  const items = [
    {
      label: "Plateforme & API",
      icon: FiServer,
      state:
        health.state === "loading"
          ? ("loading" as const)
          : health.apiOk
            ? ("up" as const)
            : ("down" as const),
      metric: health.latencyMs != null ? `${health.latencyMs} ms` : "—",
    },
    {
      label: "Base de données & licences",
      icon: FiDatabase,
      state:
        health.state === "loading"
          ? ("loading" as const)
          : health.databaseStatus === "up"
            ? ("up" as const)
            : ("down" as const),
      metric:
        health.databaseStatus === "up"
          ? "Connectée"
          : health.databaseStatus === "down"
            ? "Dégradée"
            : "—",
    },
    {
      label: "Support WhatsApp",
      icon: FiGlobe,
      state: "up" as const,
      metric: SITE_CONFIG.supportHours,
    },
  ];

  const headline =
    health.state === "operational"
      ? "Tous les systèmes vérifiés sont opérationnels."
      : health.state === "degraded"
        ? "Un service rencontre actuellement une perturbation."
        : health.state === "offline"
          ? "Impossible de joindre l'API de statut pour le moment."
          : "Vérification en cours auprès du serveur…";

  return (
    <section className="py-20 bg-[#0a1628]">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <ScrollReveal>
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#5a6b4e]/25 bg-white/[0.02] mb-5">
              <FiActivity className="w-4 h-4 text-[#8ba26f]" />
              <span className="text-xs text-[#8ba26f] font-medium tracking-wider uppercase">
                Statut en direct
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-white mb-3">
              État des <span className="text-[#6b7c5c]">services</span>
            </h2>
            <p className="text-white/70 text-base font-light max-w-md mx-auto">
              {headline}
            </p>
          </div>
        </ScrollReveal>

        <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-white/[0.02]">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-white/[0.02] border-b border-white/[0.06] text-white/65 text-xs uppercase tracking-wider">
            <div className="col-span-5">Service</div>
            <div className="col-span-4 text-center">Statut</div>
            <div className="col-span-3 text-right">Détail</div>
          </div>

          {items.map((item, i) => {
            const Icon = item.icon;
            const tone = statusTone(item.state);
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="grid grid-cols-12 gap-4 px-5 py-4 border-b border-white/[0.04] last:border-0 items-center"
              >
                <div className="col-span-5 flex items-center gap-3">
                  <Icon className="w-4 h-4 text-white/65 flex-shrink-0" />
                  <span className="text-white/85 text-sm">{item.label}</span>
                </div>
                <div className="col-span-4 flex items-center justify-center gap-2">
                  <span className={`inline-flex rounded-full h-2 w-2 ${tone.dot}`} />
                  <span className={`text-sm font-medium ${tone.text}`}>
                    {tone.label}
                  </span>
                </div>
                <div className="col-span-3 text-right">
                  <span className="text-white/70 text-xs sm:text-sm font-mono">
                    {item.metric}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-white/65 text-xs">
          <span>
            {health.checkedAt
              ? `Dernière vérification : ${health.checkedAt.toLocaleTimeString("fr-FR")}`
              : "Vérification en cours…"}
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-[#8ba26f] hover:underline disabled:opacity-50"
          >
            <FiRefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualiser
          </button>
          <Link to="/status" className="text-white/70 hover:text-white underline">
            Page détaillée
          </Link>
        </div>
      </div>
    </section>
  );
}
