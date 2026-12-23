import { Link, useLocation } from "react-router";
import { FiChevronRight, FiHome } from "react-icons/fi";

const routeNames: Record<string, string> = {
  "": "Accueil",
  offres: "Offres",
  revendeurs: "Revendeurs",
  commande: "Commande",
  paiement: "Paiement",
  support: "Support",
  contact: "Contact",
  "a-propos": "À propos",
  conditions: "Conditions",
  "politique-confidentialite": "Confidentialité",
  "mentions-legales": "Mentions légales",
  tutoriels: "Tutoriels",
  blog: "Blog",
  faq: "FAQ",
  status: "Statut réseau",
  merci: "Confirmation",
  login: "Connexion",
  "espace-client": "Gérer les playlists",
  revendeur: "Connexion",
  admin: "Administration",
};

export default function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter(Boolean);

  if (pathnames.length === 0) return null;

  return (
    <nav
      className="pt-20 pb-2 px-6 sm:px-8 max-w-6xl mx-auto"
      aria-label="Fil d'Ariane"
    >
      <ol className="flex items-center gap-2 text-xs">
        <li>
          <Link
            to="/"
            className="text-white/50 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <FiHome className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Accueil</span>
          </Link>
        </li>
        {pathnames.map((name, index) => {
          const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
          const isLast = index === pathnames.length - 1;
          return (
            <li key={name} className="flex items-center gap-2">
              <FiChevronRight className="w-3 h-3 text-white/25" />
              {isLast ? (
                <span className="text-[#C8AA6E] font-medium">
                  {routeNames[name] || name}
                </span>
              ) : (
                <Link
                  to={routeTo}
                  className="text-white/55 hover:text-white transition-colors"
                >
                  {routeNames[name] || name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
