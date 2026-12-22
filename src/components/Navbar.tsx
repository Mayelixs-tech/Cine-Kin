import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiUser } from "react-icons/fi";
import { NAV_LINKS } from "@/data/siteData";
import Logo from "./Logo";

// Preload map for route prefetching
const preloadMap: Record<string, () => Promise<unknown>> = {
  "/offres": () => import("@/pages/Offres"),
  "/revendeurs": () => import("@/pages/Revendeurs"),
  "/commande": () => import("@/pages/Commande"),
  "/tutoriels": () => import("@/pages/Tutoriels"),
  "/contact": () => import("@/pages/Contact"),
  "/faq": () => import("@/pages/Faq"),
  "/blog": () => import("@/pages/Blog"),
};

function PrefetchLink({
  to,
  children,
  className,
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [prefetched, setPrefetched] = useState(false);

  const handleMouseEnter = () => {
    if (!prefetched && preloadMap[to]) {
      preloadMap[to]();
      setPrefetched(true);
    }
  };

  return (
    <Link to={to} className={className} onMouseEnter={handleMouseEnter}>
      {children}
    </Link>
  );
}

export default function Navbar() {
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isOpen = menuOpenPath === location.pathname;
  const toggleMenu = () =>
    setMenuOpenPath((prev) =>
      prev === location.pathname ? null : location.pathname,
    );

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.nav
      aria-label="Navigation principale"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" as const }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-[#0a1628]/90 backdrop-blur-xl border-b border-white/[0.03]"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="group" aria-label="Accueil Ciné Kin Premium">
            <Logo size={32} variant="full" />
          </Link>

          <div className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <PrefetchLink
                key={link.path}
                to={link.path}
                className={`relative px-3.5 py-1.5 text-[13px] font-medium rounded-md transition-all duration-300 tracking-wide ${
                  location.pathname === link.path
                    ? "text-white"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {link.name}
                {location.pathname === link.path && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute bottom-0 left-3.5 right-3.5 h-px bg-[#5a6b4e]/60"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </PrefetchLink>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2">
            <Link
              to="/espace-client"
              className="px-4 py-2 text-xs font-semibold text-white/75 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] rounded-full transition-all tracking-wide flex items-center gap-1.5 border border-white/[0.08]"
            >
              <FiUser className="w-3.5 h-3.5" />
              Espace client
            </Link>
            <Link
              to="/commande"
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#5a6b4e] rounded-full hover:bg-[#4d5d42] transition-all tracking-wide"
            >
              Commander
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <Link
              to="/commande"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#5a6b4e] rounded-full hover:bg-[#4d5d42] transition-all tracking-wide"
            >
              Commander
            </Link>
            <button
              type="button"
              onClick={toggleMenu}
              aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={isOpen}
              className="p-2 rounded-lg text-white/70 hover:text-white transition-colors"
            >
              {isOpen ? (
                <FiX className="w-4 h-4" />
              ) : (
                <FiMenu className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden bg-[#050b14] border-t border-white/[0.08] overflow-hidden"
          >
            <div className="px-6 py-6 space-y-0.5">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`block px-4 py-2.5 rounded-lg text-xs font-medium transition-all ${
                    location.pathname === link.path
                      ? "text-white bg-white/[0.05]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              ))}

              <div className="border-t border-white/[0.08] pt-4 mt-4 space-y-1">
                <Link
                  to="/espace-client"
                  className="px-4 py-2.5 rounded-lg text-xs text-white/75 hover:text-white bg-white/[0.03] transition-all flex items-center gap-2"
                >
                  <FiUser className="w-3.5 h-3.5" />
                  Espace client
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
