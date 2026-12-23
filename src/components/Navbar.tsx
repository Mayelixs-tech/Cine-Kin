import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiArrowRight } from "react-icons/fi";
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
  "/espace-client": () => import("@/pages/client/ClientPortal"),
  "/revendeur": () => import("@/pages/reseller/ResellerPortal"),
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
    const handleScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.nav
      aria-label="Navigation principale"
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || isOpen
          ? "bg-[#0A0B0D]/90 backdrop-blur-2xl border-b border-white/[0.07]"
          : "bg-gradient-to-b from-[#0A0B0D]/85 via-[#0A0B0D]/40 to-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link to="/" className="group shrink-0" aria-label="Accueil Ciné Kin Premium">
            <Logo size={30} variant="full" />
          </Link>

          <div className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <PrefetchLink
                  key={link.path}
                  to={link.path}
                  className={`relative px-3 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? "text-white"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  {link.name}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0.5 left-3 right-3 h-[1.5px] rounded-full bg-[#C8AA6E]"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    />
                  )}
                </PrefetchLink>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center shrink-0">
            <Link
              to="/commande"
              className="btn-gold px-5 py-2 text-xs rounded-full"
            >
              Commander
              <FiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <Link
              to="/commande"
              className="btn-gold px-4 py-2 text-xs rounded-full"
            >
              Commander
            </Link>
            <button
              type="button"
              onClick={toggleMenu}
              aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={isOpen}
              className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              {isOpen ? (
                <FiX className="w-5 h-5" />
              ) : (
                <FiMenu className="w-5 h-5" />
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
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-[#0E1014] border-t border-white/[0.07] overflow-hidden"
          >
            <div className="px-5 py-4 space-y-1">
              {NAV_LINKS.map((link) => {
                const active = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "text-white bg-[#738564]/20 border border-[#8A9E79]/30"
                        : "text-white/75 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
