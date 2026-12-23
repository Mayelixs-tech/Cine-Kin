import { Link } from "react-router";
import { FiClock, FiArrowRight, FiMessageCircle, FiHome } from "react-icons/fi";
import SEO from "@/components/SEO";
import { SITE_CONFIG } from "@/data/siteData";

export type UnavailablePortalKind = "playlists" | "login" | "admin";

const PORTAL_COPY: Record<
  UnavailablePortalKind,
  {
    badge: string;
    title: string;
    description: string;
  }
> = {
  playlists: {
    badge: "Gérer les playlists",
    title: "Bientôt disponible",
    description:
      "La gestion des playlists en ligne n'est pas encore ouverte. Cette fonctionnalité sera activée dès que notre application lecteur IPTV Ciné Kin sera finalisée.",
  },
  login: {
    badge: "Connexion",
    title: "Bientôt disponible",
    description:
      "La connexion au portail en ligne n'est pas encore disponible pour le moment. Elle sera ouverte en même temps que notre application lecteur IPTV Ciné Kin.",
  },
  admin: {
    badge: "Administration",
    title: "Bientôt disponible",
    description:
      "L'accès au panneau d'administration est temporairement désactivé le temps de finaliser l'application lecteur IPTV Ciné Kin.",
  },
};

export default function ComingSoonPortal({
  kind,
}: {
  kind: UnavailablePortalKind;
}) {
  const copy = PORTAL_COPY[kind];
  const waHref = `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}`;

  return (
    <div className="min-h-[75vh] bg-[#0A0B0D] flex items-center justify-center px-6 py-20">
      <SEO
        title={`${copy.badge} — Bientôt disponible`}
        description={copy.description}
        noIndex
      />

      <div className="cine-card max-w-lg w-full rounded-2xl p-8 sm:p-10 text-center border-t border-t-[#C8AA6E]/45">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#738564]/16 border border-[#8A9E79]/30 text-[#A5B796]">
          <FiClock className="h-5 w-5" />
        </div>

        <span className="inline-block rounded-full bg-[#C8AA6E]/12 border border-[#C8AA6E]/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DEC696] mb-4">
          {copy.badge}
        </span>

        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-[-0.025em] mb-4">
          {copy.title}
        </h1>

        <p className="text-white/65 text-sm sm:text-base leading-relaxed mb-8">
          {copy.description}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/offres" className="btn-gold w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm">
            Voir nos offres
            <FiArrowRight className="w-4 h-4" />
          </Link>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-obsidian w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm"
          >
            <FiMessageCircle className="w-4 h-4 text-[#8A9E79]" />
            Contacter WhatsApp
          </a>
        </div>

        <div className="mt-7 pt-5 border-t border-white/[0.07]">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors"
          >
            <FiHome className="w-3.5 h-3.5" />
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
