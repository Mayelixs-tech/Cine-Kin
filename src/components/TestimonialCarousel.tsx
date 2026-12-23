import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { motion } from "framer-motion";
import { FiStar } from "react-icons/fi";
import "swiper/css";
import "swiper/css/pagination";
import { TESTIMONIALS } from "@/data/siteData";

export default function TestimonialCarousel() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.45 }}
    >
      <Swiper
        modules={[Autoplay, Pagination]}
        spaceBetween={20}
        slidesPerView={1}
        breakpoints={{
          640: { slidesPerView: 2 },
          1024: { slidesPerView: 3 },
        }}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop
        className="testimonial-swiper !pb-12"
      >
        {TESTIMONIALS.map((t, i) => (
          <SwiperSlide key={i} className="!h-auto">
            <div className="cine-card cine-card-hover rounded-2xl p-6 h-full flex flex-col">
              <div className="flex gap-1 mb-4" aria-label={`Note ${t.rating} sur 5`}>
                {Array.from({ length: 5 }).map((_, j) => (
                  <FiStar
                    key={j}
                    className={`w-3.5 h-3.5 ${
                      j < t.rating
                        ? "text-[#E5A93C] fill-[#E5A93C]"
                        : "text-white/15"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[#F6F4EF]/78 text-sm leading-relaxed flex-1 mb-5">
                « {t.content} »
              </p>
              <div className="pt-4 border-t border-white/[0.07]">
                <div className="font-display font-semibold text-[#F6F4EF] text-sm">
                  {t.name}
                </div>
                <div className="text-[#F6F4EF]/50 text-xs mt-0.5">{t.role}</div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <style>{`
        .testimonial-swiper .swiper-pagination-bullet {
          background: rgba(246, 244, 239, 0.2) !important;
          opacity: 1 !important;
          width: 6px !important;
          height: 6px !important;
          transition: all 0.25s !important;
        }
        .testimonial-swiper .swiper-pagination-bullet-active {
          background: #E5A93C !important;
          width: 24px !important;
          border-radius: 9999px !important;
        }
      `}</style>
    </motion.div>
  );
}
