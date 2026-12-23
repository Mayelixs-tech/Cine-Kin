import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiUser, FiArrowRight } from "react-icons/fi";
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
    const handleScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.nav
      aria-label="Navigation principale"
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled || isOpen
          ? "bg-[#08080A]/88 backdrop-blur-2xl border-b border-white/[0.07] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.8)]"
          : "bg-gradient-to-b from-[#08080A]/85 via-[#08080A]/40 to-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="group shrink-0" aria-label="Accueil Ciné Kin Premium">
            <Logo size={32} variant="full" />
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <PrefetchLink
                  key={link.path}
                  to={link.path}
                  className={`relative px-3.5 py-2 text-[13px] font-medium rounded-lg transition-colors duration-200 ${
                    active
                      ? "text-[#F6F4EF]"
                      : "text-[#F6F4EF]/65 hover:text-[#F6F4EF]"
                  }`}
                >
                  {link.name}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0.5 left-3.5 right-3.5 h-[2px] rounded-full bg-[#E5A93C]"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    />
                  )}
                </PrefetchLink>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              to="/espace-client"
              className="btn-obsidian px-4 py-2 text-xs rounded-full"
            >
              <FiUser className="w-3.5 h-3.5 text-[#E5A93C]" />
              Espace client
            </Link>
            <Link
              to="/commande"
              className="btn-gold px-5 py-2 text-xs rounded-full shadow-[0_4px_18px_rgba(229,169,60,0.22)]"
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
              className="p-2 rounded-lg text-[#F6F4EF]/80 hover:text-[#E5A93C] hover:bg-white/[0.05] transition-colors"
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
            transition={{ duration: 0.22 }}
            className="lg:hidden bg-[#0B0B0F] border-t border-white/[0.07] overflow-hidden"
          >
            <div className="px-5 py-5 space-y-1">
              {NAV_LINKS.map((link) => {
                const active = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "text-[#E5A93C] bg-[#E5A93C]/10 border border-[#E5A93C]/20"
                        : "text-[#F6F4EF]/75 hover:text-[#F6F4EF] hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>{link.name}</span>
                  </Link>
                );
              })}

              <div className="pt-4 mt-3 border-t border-white/[0.07] grid grid-cols-2 gap-2.5">
                <Link
                  to="/espace-client"
                  className="btn-obsidian py-3 px-3 rounded-xl text-xs justify-center"
                >
                  <FiUser className="w-3.5 h-3.5 text-[#E5A93C]" />
                  Espace client
                </Link>
                <Link
                  to="/revendeur"
                  className="btn-obsidian py-3 px-3 rounded-xl text-xs justify-center"
                >
                  Portail revendeur
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
