interface LogoProps {
  className?: string;
  size?: number;
  variant?: "full" | "icon";
}

export default function Logo({ className = "", size = 36, variant = "full" }: LogoProps) {
  const s = size;

  if (variant === "icon") {
    return (
      <img
        src="/images/logo-main.png"
        alt="Ciné Kin Premium"
        width={s}
        height={s}
        className={`rounded-xl object-cover ring-1 ring-[#E5A93C]/30 ${className}`}
        style={{ width: s, height: s }}
      />
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/images/logo-main.png"
        alt=""
        width={s}
        height={s}
        className="rounded-xl object-cover ring-1 ring-[#E5A93C]/30 shadow-sm"
        style={{ width: s, height: s }}
      />
      <span
        className="font-display font-bold tracking-[-0.02em] flex items-baseline gap-1.5"
        style={{
          fontSize: Math.max(15, s * 0.48),
          lineHeight: 1,
        }}
      >
        <span className="text-[#F6F4EF]">Ciné Kin</span>
        <span className="text-[#E5A93C] font-semibold">Premium</span>
      </span>
    </div>
  );
}
