import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { LucideIcon } from "lucide-react";
import { LogOut, Menu, X, ExternalLink } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Logo from "@/components/Logo";

export type AdminMenuItem = { key: string; label: string; icon: LucideIcon };

type AdminUser = { name?: string | null; email?: string | null; avatar?: string | null };

export default function AuthLayout({
  menu,
  active,
  onSelect,
  user,
  onLogout,
  title,
  children,
}: {
  menu: AdminMenuItem[];
  active: string;
  onSelect: (key: string) => void;
  user: AdminUser | null;
  onLogout: () => void;
  title: string;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const initial = (user?.name || "A").charAt(0).toUpperCase();

  const nav = (
    <nav className="flex flex-col gap-1 px-3 py-3">
      {menu.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              onSelect(item.key);
              setMobileOpen(false);
            }}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E] ${
              isActive
                ? "bg-white text-[#0A0B0D] font-semibold shadow-sm"
                : "text-white/70 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-auto border-t border-white/[0.07] p-3 space-y-2">
      <Link
        to="/"
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-white/55 hover:bg-white/[0.04] hover:text-white transition-colors"
      >
        <span>Voir le site public</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </Link>
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
        <Avatar className="h-9 w-9 shrink-0 border border-[#C8AA6E]/30">
          {user?.avatar ? <AvatarImage src={user.avatar} alt="" /> : null}
          <AvatarFallback className="bg-[#738564]/20 text-xs font-semibold text-[#A5B796]">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium leading-none text-white">
            {user?.name || "Admin"}
          </p>
          <p className="mt-1 truncate text-xs text-white/50">
            {user?.email || "—"}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Déconnexion"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-red-500/15 hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E]"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  const sidebarInner = (
    <>
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/[0.07]">
        <Logo size={28} variant="full" />
        <span className="rounded-md bg-[#738564]/18 border border-[#8A9E79]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A5B796]">
          Admin
        </span>
      </div>
      {nav}
      {footer}
    </>
  );

  return (
    <div className="flex min-h-screen bg-[#0A0B0D] text-[#F5F5F3]">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0C0D10] border-r border-white/[0.07] md:flex">
        {sidebarInner}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-[#0C0D10] border-r border-white/[0.08] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.06]"
              aria-label="Fermer le menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarInner}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-white/[0.07] bg-[#0A0B0D]/90 px-4 backdrop-blur-xl md:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.06] md:hidden"
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-white md:text-xl">
            {title}
          </h1>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
