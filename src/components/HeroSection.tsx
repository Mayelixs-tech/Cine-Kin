import { Link } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  FiPlay,
  FiArrowRight,
  FiMessageCircle,
  FiShield,
  FiZap,
  FiTv,
} from "react-icons/fi";

const GUARANTEES = [
  {
    icon: FiZap,
    title: "Activation en quelques minutes",
    desc: "Vos accès sont prêts dès la confirmation.",
  },
  {
    icon: FiShield,
    title: "Sans engagement",
    desc: "Aucune reconduction cachée, liberté totale.",
  },
  {
    icon: FiMessageCircle,
    title: "Support humain 7j/7",
    desc: "Une vraie équipe joignable sur WhatsApp.",
  },
];

const KEY_FIGURES = [
  { value: "15 000+", label: "Chaînes en direct" },
  { value: "50 000+", label: "Films & séries VOD" },
  { value: "4K UHD", label: "Flux anti-freeze" },
  { value: "7j/7", label: "Support direct" },
];

export default function HeroSection() {
  const reduce = useReducedMotion();

  const entrance = (delay: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.25, delay } }
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: "easeOut" as const },
        };

  return (
    <section className="relative min-h-[92dvh] flex flex-col justify-center overflow-hidden bg-[#08080A] cinema-grain">
      {/* Full-bleed cinema backdrop with directional obsidian vignette */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          src="/images/hero-main.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-35 scale-[1.02]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #08080A 0%, rgba(8,8,10,0.88) 48%, rgba(8,8,10,0.52) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,8,10,0.6) 0%, transparent 28%, rgba(8,8,10,0.75) 82%, #08080A 100%)",
          }}
        />
        <div
          className="absolute -top-24 left-1/4 w-[620px] h-[420px] opacity-60"
          style={{
            background:
              "radial-gradient(ellipse, rgba(229,169,60,0.12) 0%, transparent 65%)",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-8 pt-28 pb-16 lg:pt-32 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Editorial copy column */}
          <div className="lg:col-span-7 text-left">
            <motion.p
              {...entrance(0.05)}
              className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E5A93C] mb-5"
            >
              Ciné Kin Premium · Streaming 4K UHD
            </motion.p>

            <motion.h1
              {...entrance(0.12)}
              className="font-display font-bold text-4xl sm:text-5xl md:text-6xl lg:text-[64px] text-[#F6F4EF] tracking-[-0.03em] leading-[1.04] mb-6"
            >
              Le cinéma et la TV 4K,{" "}
              <span className="text-[#E5A93C]">sans limites.</span>
            </motion.h1>

            <motion.p
              {...entrance(0.2)}
              className="text-[#F6F4EF]/72 text-base sm:text-lg leading-relaxed max-w-xl mb-9"
            >
              Accédez instantanément à plus de 15 000 chaînes internationales,
              sport en direct et 50 000 films et séries en qualité HD, Full HD
              et 4K sur Smart TV, Android, iOS et ordinateur.
            </motion.p>

            {/* Primary & secondary CTAs */}
            <motion.div
              {...entrance(0.28)}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-10"
            >
              <Link
                to="/offres"
                className="btn-gold px-7 py-4 rounded-xl text-sm sm:text-base shadow-[0_8px_28px_rgba(229,169,60,0.28)]"
              >
                <FiPlay className="w-4 h-4 fill-current" />
                Voir les offres
                <FiArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/commande?plan=trial&type=client"
                className="btn-obsidian px-7 py-4 rounded-xl text-sm sm:text-base"
              >
                Essai gratuit 24h
              </Link>
              <Link
                to="/revendeurs"
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 text-sm font-medium text-[#F6F4EF]/65 hover:text-[#E5A93C] transition-colors"
              >
                Espace revendeur
                <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>

            {/* Guarantees strip */}
            <motion.div
              {...entrance(0.36)}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/[0.08]"
            >
              {GUARANTEES.map((g) => (
                <div key={g.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#E5A93C]/12 border border-[#E5A93C]/25 flex items-center justify-center shrink-0 mt-0.5">
                    <g.icon className="w-4 h-4 text-[#E5A93C]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#F6F4EF] leading-snug">
                      {g.title}
                    </div>
                    <p className="text-xs text-[#F6F4EF]/55 mt-0.5 leading-relaxed">
                      {g.desc}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Cinema showcase preview column */}
          <motion.div
            {...entrance(0.24)}
            className="lg:col-span-5 hidden lg:block"
          >
            <div className="cine-card rounded-2xl p-3 shadow-cinema">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#0E0E12]">
                <img
                  src="/images/iptv-interface.jpg"
                  alt="Interface Ciné Kin Premium sur grand écran"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5A93C]">
                      <FiTv className="w-3.5 h-3.5" />
                      Multi-appareils
                    </span>
                    <p className="font-display font-semibold text-[#F6F4EF] text-lg leading-tight mt-1">
                      Smart TV, Box Android, Apple TV & Mobile
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#08080A]/80 border border-[#E5A93C]/35 text-[11px] font-mono font-semibold text-[#E5A93C] shrink-0">
                    4K HDR
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-3">
                {KEY_FIGURES.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#0B0B0F] border border-white/[0.06] px-4 py-3"
                  >
                    <div className="font-display font-bold text-xl text-[#F6F4EF] tabular-nums tracking-tight">
                      {item.value}
                    </div>
                    <div className="text-[11px] text-[#F6F4EF]/55 mt-0.5">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Compact mobile figures bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-10 lg:hidden">
          {KEY_FIGURES.map((item) => (
            <div
              key={item.label}
              className="cine-card rounded-xl px-4 py-3.5 text-center"
            >
              <div className="font-display font-bold text-xl text-[#F6F4EF] tabular-nums">
                {item.value}
              </div>
              <div className="text-[11px] text-[#F6F4EF]/55 mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
