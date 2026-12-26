import { useState } from "react";
import { Link } from "react-router";
import { MonitorSmartphone, ArrowLeft } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Logo from "@/components/Logo";
import { formatMacInput, isValidMac } from "@/lib/licenseFormat";

export default function ClientLogin() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [mac, setMac] = useState("");
  const [pin, setPin] = useState("");

  const login = trpc.clientPortal.login.useMutation({
    onSuccess: async () => {
      await utils.clientPortal.getDashboard.invalidate();
    },
    onError: (e) => toast(e.message || "Connexion impossible", "error"),
  });

  const macComplete = isValidMac(mac);
  const pinComplete = pin.length === 6;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!macComplete || !pinComplete) return;
    login.mutate({ mac, pin });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0B0D] px-6 relative overflow-hidden">
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size={36} variant="full" className="mb-5" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#738564]/16 border border-[#8A9E79]/30 px-3 py-1 text-xs font-medium text-[#A5B796]">
            <MonitorSmartphone className="h-3.5 w-3.5" />
            <span>Gérer les playlists</span>
          </div>
        </div>

        <form onSubmit={submit} className="cine-card space-y-5 rounded-2xl p-6">
          <div className="space-y-2">
            <Label htmlFor="c-mac" className="text-white/70 text-xs">
              Adresse MAC de votre appareil
            </Label>
            <input
              id="c-mac"
              value={mac}
              onChange={(e) => setMac(formatMacInput(e.target.value))}
              placeholder="00:11:22:33:44:55"
              inputMode="text"
              autoCapitalize="characters"
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-[#0A0B0D] px-3 text-center font-mono text-base tracking-widest text-white placeholder-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="c-pin" className="text-white/70 text-xs">
              Code PIN (6 chiffres)
            </Label>
            <input
              id="c-pin"
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-[#0A0B0D] px-3 text-center font-mono text-2xl tracking-[0.45em] text-white placeholder-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E]"
            />
          </div>

          <Button
            type="submit"
            disabled={login.isPending || !macComplete || !pinComplete}
            className="h-11 w-full rounded-xl bg-white text-[#0A0B0D] font-semibold hover:bg-[#ECECE8]"
          >
            {login.isPending ? "Connexion…" : "Accéder à mes playlists"}
          </Button>

          <p className="text-[11px] leading-relaxed text-white/45 text-center pt-1">
            Retrouvez votre adresse MAC et votre PIN dans l&apos;onglet{" "}
            <span className="text-[#C8AA6E]">Licence &amp; App</span> de Ciné Kin Player
            (disponible après activation de l&apos;appareil).
          </p>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au site Ciné Kin
          </Link>
        </div>
      </div>
    </div>
  );
}
