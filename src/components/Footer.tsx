import { Link } from "react-router";
import { FiMail, FiPhone, FiClock, FiArrowUpRight } from "react-icons/fi";
import { SITE_CONFIG } from "@/data/siteData";
import Logo from "./Logo";

export default function Footer() {
  const linkGroups = [
    {
      title: "Navigation",
      links: [
        { name: "Accueil", path: "/" },
        { name: "Nos offres", path: "/offres" },
        { name: "Commander", path: "/commande" },
        { name: "Revendeurs", path: "/revendeurs" },
        { name: "Statut réseau", path: "/status" },
      ],
    },
    {
      title: "Accès & Aide",
      links: [
        { name: "Gérer les playlists", path: "/espace-client" },
        { name: "Connexion", path: "/revendeur" },
        { name: "Tutoriels d'installation", path: "/tutoriels" },
        { name: "FAQ & Support", path: "/support" },
        { name: "Nous contacter", path: "/contact" },
      ],
    },
    {
      title: "Informations",
      links: [
        { name: "À propos", path: "/a-propos" },
        { name: "Blog", path: "/blog" },
        { name: "Conditions d'utilisation", path: "/conditions" },
        { name: "Confidentialité", path: "/politique-confidentialite" },
        { name: "Mentions légales", path: "/mentions-legales" },
      ],
    },
  ];

  const waHref = `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/[+\s]/g, "")}`;

  return (
    <footer className="relative bg-[#0C0D10] border-t border-white/[0.06]">
      <div className="divider-gold" />
      <div className="max-w-6xl mx-auto px-6 sm:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8">
          <div className="lg:col-span-2">
            <Link to="/" className="mb-5 inline-block" aria-label="Accueil Ciné Kin Premium">
              <Logo size={32} variant="full" />
            </Link>
            <p className="text-white/55 text-sm leading-relaxed mb-6 max-w-sm">
              {SITE_CONFIG.description}
            </p>
            <div className="space-y-2.5 text-sm">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-white/70 hover:text-white transition-colors"
              >
                <FiPhone className="w-4 h-4 text-[#8A9E79] shrink-0" />
                <span>WhatsApp : {SITE_CONFIG.whatsappNumber}</span>
                <FiArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </a>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="flex items-center gap-2.5 text-white/70 hover:text-white transition-colors"
              >
                <FiMail className="w-4 h-4 text-[#8A9E79] shrink-0" />
                <span>{SITE_CONFIG.email}</span>
              </a>
              <div className="flex items-center gap-2.5 text-white/55">
                <FiClock className="w-4 h-4 text-[#C8AA6E]/80 shrink-0" />
                <span>Support {SITE_CONFIG.supportHours}</span>
              </div>
            </div>
          </div>

          {linkGroups.map((group) => (
            <div key={group.title}>
              <h3 className="font-display font-semibold text-white/85 text-xs tracking-[0.14em] uppercase mb-4">
                {group.title}
              </h3>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-white/60 hover:text-white transition-colors text-sm"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/40 text-xs tracking-wide text-center sm:text-left">
            &copy; {SITE_CONFIG.year} {SITE_CONFIG.name}. Tous droits réservés.
          </p>
          <div className="flex items-center gap-4 text-xs text-white/45">
            <Link to="/status" className="inline-flex items-center gap-2 hover:text-white/80 transition-colors">
              <span className="h-2 w-2 rounded-full bg-[#8A9E79]" />
              Services opérationnels
            </Link>
            <span className="text-white/15">•</span>
            <Link to="/admin" className="hover:text-[#C8AA6E] transition-colors">
              Administration
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
