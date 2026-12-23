import type { LucideIcon } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

export function StatCard({
  icon: Icon,
  label,
  value,
  tone = "olive",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  tone?: "olive" | "amber" | "blue" | "emerald";
}) {
  const tones: Record<string, string> = {
    olive: "bg-[#E5A93C]/12 border border-[#E5A93C]/25 text-[#E5A93C]",
    amber: "bg-amber-400/12 border border-amber-400/25 text-amber-300",
    blue: "bg-sky-400/12 border border-sky-400/25 text-sky-400",
    emerald: "bg-emerald-400/12 border border-emerald-400/25 text-emerald-400",
  };
  return (
    <div className="cine-card rounded-2xl p-5">
      <div className={`mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="font-display text-2xl font-bold text-[#F6F4EF] tabular-nums">
        {value}
      </div>
      <div className="text-xs font-medium text-[#F6F4EF]/55 mt-1">{label}</div>
    </div>
  );
}

export function LicenseSelect({
  showCost = false,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { showCost?: boolean }) {
  return (
    <select
      {...props}
      className={`h-10 w-full rounded-xl border border-white/[0.12] bg-[#08080A] px-3 text-sm text-[#F6F4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] ${className}`}
    >
      <option value="12_months">{showCost ? "12 mois — 1 crédit" : "12 mois"}</option>
      <option value="unlimited">{showCost ? "Illimitée — 2 crédits" : "Illimitée"}</option>
    </select>
  );
}

export function SectionCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="cine-card rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
        <h2 className="font-display text-base font-semibold text-[#F6F4EF]">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}
