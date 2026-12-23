import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiTv, FiFilm, FiMonitor, FiGrid, FiMaximize2 } from "react-icons/fi";
import ScrollReveal from "./ScrollReveal";
import LazyImage from "./LazyImage";

const galleryItems = [
  {
    id: 1,
    title: "Guide Électronique des Programmes",
    description: "Consultez les programmes de toutes vos chaînes en temps réel avec notre EPG intégré.",
    icon: FiTv,
    image: "/images/gallery-epg.jpg",
  },
  {
    id: 2,
    title: "Catalogue VOD Films & Séries",
    description: "Plus de 50 000 films et séries classés par genre, mis à jour chaque semaine.",
    icon: FiFilm,
    image: "/images/gallery-vod.jpg",
  },
  {
    id: 3,
    title: "Multi-écrans fluides",
    description: "Profitez de vos programmes sur TV, smartphone, tablette ou ordinateur.",
    icon: FiMonitor,
    image: "/images/gallery-multi.jpg",
  },
  {
    id: 4,
    title: "Grille de chaînes internationale",
    description: "15 000+ chaînes sport, cinéma et actualités organisées par pays.",
    icon: FiGrid,
    image: "/images/gallery-grid.jpg",
  },
];

export default function Gallery() {
  const [selected, setSelected] = useState<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const selectedItem = galleryItems.find((g) => g.id === selected);

  useEffect(() => {
    if (selected === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section className="py-24 bg-[#08080A]">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <ScrollReveal className="mb-12">
          <p className="text-[#E5A93C] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Aperçu de l'interface
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-[#F6F4EF] tracking-[-0.025em] mb-3">
            Pensée pour le grand écran
          </h2>
          <p className="text-[#F6F4EF]/65 text-base max-w-xl">
            Navigation rapide, zapping instantané et catalogue organisé pour toute la famille.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {galleryItems.map((item, i) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.id} delay={i * 0.06}>
                <button
                  type="button"
                  onClick={() => setSelected(item.id)}
                  className="group relative w-full text-left cine-card cine-card-hover rounded-2xl overflow-hidden block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
                >
                  <div className="aspect-video relative">
                    <LazyImage src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/45 to-transparent" />
                    <div className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-[#08080A]/70 border border-white/10 flex items-center justify-center text-[#F6F4EF]/70 group-hover:text-[#E5A93C] group-hover:border-[#E5A93C]/40 transition-colors">
                      <FiMaximize2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-5">
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <div className="w-8 h-8 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/30 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-[#E5A93C]" />
                        </div>
                        <h3 className="font-display font-semibold text-[#F6F4EF] text-base group-hover:text-[#E5A93C] transition-colors">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-[#F6F4EF]/65 text-sm leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {selected !== null && selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[90] flex items-center justify-center p-4 sm:p-8"
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative max-w-4xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fermer"
                className="absolute -top-11 right-0 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-[#F6F4EF] hover:bg-[#E5A93C] hover:text-[#08080A] transition-colors"
              >
                <FiX className="w-4 h-4" />
              </button>
              <div className="rounded-2xl overflow-hidden border border-white/10 shadow-cinema">
                <img
                  src={selectedItem.image}
                  alt={selectedItem.title}
                  className="w-full h-auto"
                />
              </div>
              <div className="mt-4 text-center">
                <h3 className="font-display font-semibold text-[#F6F4EF] text-lg">{selectedItem.title}</h3>
                <p className="text-[#F6F4EF]/60 text-sm mt-1">{selectedItem.description}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
