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
      label: "API & Edge Cloudflare Workers",
      description: "Points d'accès tRPC, authentification et portails",
      icon: FiServer,
      ok: health.apiOk,
      loading: health.state === "loading",
      detail: health.latencyMs != null ? `${health.latencyMs} ms` : "—",
    },
    {
      label: "Base de données Cloudflare D1",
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
    <div className="min-h-screen bg-[#08080A] pb-24">
      <SEO
        title="Statut des services"
        description="Vérifiez en direct la disponibilité de l'API Cloudflare Workers et de la base de données Cloudflare D1 Ciné Kin Premium."
      />

      <section className="pt-10 pb-12">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 text-center">
          <ScrollReveal>
            <div
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 ${
                isLoading
                  ? "border-white/15 bg-white/5 text-[#F6F4EF]/75"
                  : isHealthy
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-[#E5A93C]/35 bg-[#E5A93C]/10 text-[#E5A93C]"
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

            <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#F6F4EF] mb-4 tracking-[-0.03em]">
              Statut des <span className="text-[#E5A93C]">services</span>
            </h1>
            <p className="text-[#F6F4EF]/65 text-base max-w-lg mx-auto">
              État vérifié en direct auprès de la sonde serveur{" "}
              <code className="font-mono text-xs px-2 py-0.5 rounded bg-white/[0.06] text-[#E5A93C]">
                /api/health/ready
              </code>
              .
            </p>
          </ScrollReveal>
        </div>
      </section>

      <section className="pb-10">
        <div className="max-w-3xl mx-auto px-6 sm:px-8">
          <div className="cine-card rounded-2xl overflow-hidden">
            {services.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/[0.06] last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#E5A93C]/10 border border-[#E5A93C]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-[#E5A93C]" />
                    </div>
                    <div>
                      <div className="text-[#F6F4EF] text-sm font-medium">
                        {item.label}
                      </div>
                      <div className="text-[#F6F4EF]/55 text-xs">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-12 sm:pl-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full h-2 w-2 ${
                          item.loading
                            ? "bg-white/40"
                            : item.ok
                              ? "bg-emerald-400"
                              : "bg-[#E5A93C]"
                        }`}
                      />
                      <span
                        className={`text-xs font-medium ${
                          item.loading
                            ? "text-[#F6F4EF]/65"
                            : item.ok
                              ? "text-emerald-400"
                              : "text-[#E5A93C]"
                        }`}
                      >
                        {item.loading
                          ? "Vérification…"
                          : item.ok
                            ? "Opérationnel"
                            : "Indisponible"}
                      </span>
                    </div>
                    <span className="text-[#F6F4EF]/70 text-xs font-mono tabular-nums min-w-20 text-right">
                      {item.detail}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="max-w-3xl mx-auto px-6 sm:px-8 text-center space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-[#F6F4EF]/60">
            <span>
              {health.checkedAt
                ? `Dernière vérification : ${health.checkedAt.toLocaleTimeString("fr-FR")}`
                : "Vérification initiale…"}
            </span>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="btn-obsidian px-4 py-2 rounded-xl text-xs disabled:opacity-50"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 text-[#E5A93C] ${refreshing ? "animate-spin" : ""}`} />
              Actualiser maintenant
            </button>
          </div>

          <div className="pt-2">
            <Link to="/" className="text-[#E5A93C] text-sm hover:text-[#F2C265] font-medium transition-colors">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
