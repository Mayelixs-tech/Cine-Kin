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
    title: "Activation rapide",
    desc: "Vos accès en quelques minutes.",
  },
  {
    icon: FiShield,
    title: "Sans engagement",
    desc: "Liberté totale, zéro frais caché.",
  },
  {
    icon: FiMessageCircle,
    title: "Support humain 7j/7",
    desc: "Assistance directe sur WhatsApp.",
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
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: "easeOut" as const },
        };

  return (
    <section className="relative min-h-[86dvh] flex flex-col justify-center overflow-hidden bg-[#0A0B0D] cinema-grain">
      {/* Subtle cinema backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          src="/images/hero-main.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-28 scale-[1.02]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #0A0B0D 0%, rgba(10,11,13,0.90) 50%, rgba(10,11,13,0.58) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(10,11,13,0.65) 0%, transparent 30%, rgba(10,11,13,0.78) 82%, #0A0B0D 100%)",
          }}
        />
        <div
          className="absolute -top-24 left-1/4 w-[560px] h-[380px] opacity-45"
          style={{
            background:
              "radial-gradient(ellipse, rgba(115,133,100,0.12) 0%, rgba(200,170,110,0.06) 45%, transparent 70%)",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-8 pt-28 pb-16 lg:pt-32 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Editorial copy */}
          <div className="lg:col-span-7 text-left">
            <motion.p
              {...entrance(0.04)}
              className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C8AA6E] mb-5"
            >
              Ciné Kin Premium · Streaming 4K UHD
            </motion.p>

            <motion.h1
              {...entrance(0.1)}
              className="font-display font-bold text-4xl sm:text-5xl md:text-6xl lg:text-[62px] text-white tracking-[-0.03em] leading-[1.04] mb-6"
            >
              Le cinéma et la TV 4K,{" "}
              <span className="text-white/60">sans limites.</span>
            </motion.h1>

            <motion.p
              {...entrance(0.18)}
              className="text-white/70 text-base sm:text-lg leading-relaxed max-w-xl mb-9"
            >
              Accédez à plus de 15 000 chaînes internationales, le sport en
              direct et 50 000 films et séries en HD, Full HD et 4K sur tous vos
              écrans.
            </motion.p>

            {/* Primary & secondary CTAs */}
            <motion.div
              {...entrance(0.24)}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-10"
            >
              <Link
                to="/offres"
                className="btn-gold px-7 py-4 rounded-xl text-sm sm:text-base"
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
            </motion.div>

            {/* Guarantees strip */}
            <motion.div
              {...entrance(0.32)}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/[0.08]"
            >
              {GUARANTEES.map((g) => (
                <div key={g.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#738564]/15 border border-[#8A9E79]/25 flex items-center justify-center shrink-0 mt-0.5">
                    <g.icon className="w-4 h-4 text-[#9AB088]" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white leading-snug">
                      {g.title}
                    </div>
                    <p className="text-xs text-white/50 mt-0.5 leading-relaxed">
                      {g.desc}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Cinema showcase preview */}
          <motion.div
            {...entrance(0.2)}
            className="lg:col-span-5 hidden lg:block"
          >
            <div className="cine-card rounded-2xl p-3 shadow-cinema">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#101215]">
                <img
                  src="/images/iptv-interface.jpg"
                  alt="Interface Ciné Kin Premium sur grand écran"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0D] via-[#0A0B0D]/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C8AA6E]">
                      <FiTv className="w-3.5 h-3.5" />
                      Multi-appareils
                    </span>
                    <p className="font-display font-semibold text-white text-lg leading-tight mt-1">
                      Smart TV, Box Android, Apple TV & Mobile
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#0A0B0D]/80 border border-[#C8AA6E]/35 text-[11px] font-mono font-semibold text-[#C8AA6E] shrink-0">
                    4K HDR
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-3">
                {KEY_FIGURES.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#0C0D10] border border-white/[0.06] px-4 py-3"
                  >
                    <div className="font-display font-bold text-xl text-white tabular-nums tracking-tight">
                      {item.value}
                    </div>
                    <div className="text-[11px] text-white/50 mt-0.5">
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
              <div className="font-display font-bold text-xl text-white tabular-nums">
                {item.value}
              </div>
              <div className="text-[11px] text-white/50 mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
