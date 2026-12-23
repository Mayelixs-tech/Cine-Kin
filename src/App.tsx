import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import ComingSoonPortal from "./pages/ComingSoonPortal";
import { useAnalytics } from "./hooks/useAnalytics";

// Lazy load pages for performance
const Offres = lazy(() => import("./pages/Offres"));
const Revendeurs = lazy(() => import("./pages/Revendeurs"));
const Commande = lazy(() => import("./pages/Commande"));
const Paiement = lazy(() => import("./pages/Paiement"));
const Support = lazy(() => import("./pages/Support"));
const APropos = lazy(() => import("./pages/APropos"));
const Conditions = lazy(() => import("./pages/Conditions"));
const Contact = lazy(() => import("./pages/Contact"));
const PolitiqueConfidentialite = lazy(() => import("./pages/PolitiqueConfidentialite"));
const MentionsLegales = lazy(() => import("./pages/MentionsLegales"));
const Tutoriels = lazy(() => import("./pages/Tutoriels"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const Faq = lazy(() => import("./pages/Faq"));
const ThankYou = lazy(() => import("./pages/ThankYou"));
const Status = lazy(() => import("./pages/Status"));

// Note : AdminPanel (`./pages/admin/AdminPanel`), ResellerPortal
// (`./pages/reseller/ResellerPortal`) et ClientPortal
// (`./pages/client/ClientPortal`) restent conservés dans le dépôt et seront
// réactivés ici dès la finalisation de l'application lecteur IPTV.

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "easeOut" as const,
  duration: 0.2,
};

function AnimatedPage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={pageTransition}
    >
      {children}
    </motion.div>
  );
}

function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0B0D] flex flex-col items-center justify-center gap-4">
          <div className="w-9 h-9 border-2 border-[#C8AA6E]/20 border-t-[#C8AA6E] rounded-full animate-spin" />
          <span className="text-[#F6F4EF]/50 text-xs tracking-[0.16em] uppercase">Chargement</span>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

export default function App() {
  const location = useLocation();
  useAnalytics();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<Layout />}>
          <Route path="/" element={<AnimatedPage><Home /></AnimatedPage>} />
          <Route path="/offres" element={<LazyPage><AnimatedPage><Offres /></AnimatedPage></LazyPage>} />
          <Route path="/revendeurs" element={<LazyPage><AnimatedPage><Revendeurs /></AnimatedPage></LazyPage>} />
          <Route path="/commande" element={<LazyPage><AnimatedPage><Commande /></AnimatedPage></LazyPage>} />
          <Route path="/paiement" element={<LazyPage><AnimatedPage><Paiement /></AnimatedPage></LazyPage>} />
          <Route path="/support" element={<LazyPage><AnimatedPage><Support /></AnimatedPage></LazyPage>} />
          <Route path="/a-propos" element={<LazyPage><AnimatedPage><APropos /></AnimatedPage></LazyPage>} />
          <Route path="/conditions" element={<LazyPage><AnimatedPage><Conditions /></AnimatedPage></LazyPage>} />
          <Route path="/contact" element={<LazyPage><AnimatedPage><Contact /></AnimatedPage></LazyPage>} />
          <Route path="/politique-confidentialite" element={<LazyPage><AnimatedPage><PolitiqueConfidentialite /></AnimatedPage></LazyPage>} />
          <Route path="/mentions-legales" element={<LazyPage><AnimatedPage><MentionsLegales /></AnimatedPage></LazyPage>} />
          <Route path="/tutoriels" element={<LazyPage><AnimatedPage><Tutoriels /></AnimatedPage></LazyPage>} />
          <Route path="/blog" element={<LazyPage><AnimatedPage><Blog /></AnimatedPage></LazyPage>} />
          <Route path="/blog/:id" element={<LazyPage><AnimatedPage><BlogArticle /></AnimatedPage></LazyPage>} />
          <Route path="/faq" element={<LazyPage><AnimatedPage><Faq /></AnimatedPage></LazyPage>} />
          <Route path="/merci" element={<LazyPage><AnimatedPage><ThankYou /></AnimatedPage></LazyPage>} />
          <Route path="/status" element={<LazyPage><AnimatedPage><Status /></AnimatedPage></LazyPage>} />
          <Route
            path="/espace-client"
            element={<AnimatedPage><ComingSoonPortal kind="playlists" /></AnimatedPage>}
          />
          <Route
            path="/revendeur"
            element={<AnimatedPage><ComingSoonPortal kind="login" /></AnimatedPage>}
          />
          <Route
            path="/login"
            element={<AnimatedPage><ComingSoonPortal kind="login" /></AnimatedPage>}
          />
          <Route
            path="/admin"
            element={<AnimatedPage><ComingSoonPortal kind="admin" /></AnimatedPage>}
          />
          <Route path="*" element={<LazyPage><AnimatedPage><NotFound /></AnimatedPage></LazyPage>} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}
