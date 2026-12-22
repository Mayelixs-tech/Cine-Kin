import { motion } from "framer-motion";
import { Link } from "react-router";
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiDatabase,
  FiGlobe,
  FiRefreshCw,
  FiServer,
} from "react-icons/fi";
import SEO from "@/components/SEO";
import ScrollReveal from "@/components/ScrollReveal";
import { usePlatformHealth } from "@/hooks/usePlatformHealth";
import { SITE_CONFIG } from "@/data/siteData";

export default function Status() {
  const { health, refreshing, refresh } = usePlatformHealth();

  const services = [
    {
      label: "API & Serveur Web",
      description: "Points d'accès tRPC, authentification et portails",
      icon: FiServer,
      ok: health.apiOk,
      loading: health.state === "loading",
      detail: health.latencyMs != null ? `${health.latencyMs} ms` : "—",
    },
    {
      label: "Base de données MySQL",
      description: "Licences applicatives, comptes clients et revendeurs",
      icon: FiDatabase,
      ok: health.databaseStatus === "up",
      loading: health.state === "loading",
      detail:
        health.databaseStatus === "up"
          ? "Connectée"
          : health.databaseStatus === "down"
            ? "Indisponible"
            : "—",
    },
    {
      label: "Support client WhatsApp",
      description: `Horaires : ${SITE_CONFIG.supportHours}`,
      icon: FiGlobe,
      ok: true,
      loading: false,
      detail: SITE_CONFIG.whatsappNumber,
    },
  ];

  const isHealthy = health.state === "operational";
  const isLoading = health.state === "loading";

  return (
    <div className="min-h-screen bg-[#0a1628] pt-24">
      <SEO
        title="Statut des services"
        description="Vérifiez en direct la disponibilité de l'API et de la base de données Ciné Kin Premium."
      />

      <section className="py-16">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <div
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 ${
                isLoading
                  ? "border-white/15 bg-white/5 text-white/75"
                  : isHealthy
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-400"
              }`}
            >
              {isLoading ? (
                <FiActivity className="w-4 h-4" />
              ) : isHealthy ? (
                <FiCheckCircle className="w-4 h-4" />
              ) : (
                <FiAlertTriangle className="w-4 h-4" />
              )}
              <span className="text-xs font-medium">
                {isLoading
                  ? "Vérification de l'état des services…"
                  : isHealthy
                    ? "Tous les systèmes vérifiés sont opérationnels"
                    : "Perturbation détectée sur un service"}
              </span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl text-white mb-4">
              Statut des <span className="text-[#6b7c5c]">services</span>
            </h1>
            <p className="text-white/70 text-base font-light max-w-lg mx-auto">
              État vérifié en direct auprès de la sonde serveur{" "}
              <code className="text-white/85">/api/health/ready</code>.
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="pb-12">
        <div className="max-w-3xl mx-auto px-6 sm:px-8">
          <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-white/[0.02]">
            {services.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.05] last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="w-4 h-4 text-white/65 mt-1 shrink-0" />
                    <div>
                      <div className="text-white/90 text-sm font-medium">
                        {item.label}
                      </div>
                      <div className="text-white/60 text-xs">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-7 sm:pl-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full h-2 w-2 ${
                          item.loading
                            ? "bg-white/40"
                            : item.ok
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                        }`}
                      />
                      <span
                        className={`text-xs font-medium ${
                          item.loading
                            ? "text-white/65"
                            : item.ok
                              ? "text-emerald-400"
                              : "text-amber-400"
                        }`}
                      >
                        {item.loading
                          ? "Vérification…"
                          : item.ok
                            ? "Opérationnel"
                            : "Indisponible"}
                      </span>
                    </div>
                    <span className="text-white/65 text-xs font-mono min-w-20 text-right">
                      {item.detail}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pb-24">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 text-center space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-white/65">
            <span>
              {health.checkedAt
                ? `Dernière vérification : ${health.checkedAt.toLocaleTimeString("fr-FR")}`
                : "Vérification initiale…"}
            </span>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white/85 hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              <FiRefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Actualiser maintenant
            </button>
          </div>

          <div className="pt-4">
            <Link to="/" className="text-[#8ba26f] text-sm hover:underline">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
