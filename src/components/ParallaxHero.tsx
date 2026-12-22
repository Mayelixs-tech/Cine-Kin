import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

interface ParallaxHeroProps {
  children: React.ReactNode;
}

export default function ParallaxHero({ children }: ParallaxHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.35]);

  return (
    <div ref={containerRef} className="relative overflow-hidden">
      <motion.div
        style={reduceMotion ? undefined : { y, opacity }}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </div>
  );
}
