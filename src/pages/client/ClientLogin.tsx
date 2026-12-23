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
    <div className="flex min-h-screen items-center justify-center bg-[#08080A] px-6 relative overflow-hidden">
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-[560px]"
        style={{
          background:
            "radial-gradient(ellipse, rgba(229,169,60,0.10) 0%, transparent 65%)",
        }}
      />
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size={36} variant="full" className="mb-5" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E5A93C]/12 border border-[#E5A93C]/25 px-3 py-1 text-xs font-semibold text-[#E5A93C]">
            <MonitorSmartphone className="h-3.5 w-3.5" />
            <span>Espace client</span>
          </div>
        </div>

        <form onSubmit={submit} className="cine-card space-y-5 rounded-2xl p-6">
          <div className="space-y-2">
            <Label htmlFor="c-mac" className="text-[#F6F4EF]/75 text-xs">
              Adresse MAC de votre appareil
            </Label>
            <input
              id="c-mac"
              value={mac}
              onChange={(e) => setMac(formatMacInput(e.target.value))}
              placeholder="00:11:22:33:44:55"
              inputMode="text"
              autoCapitalize="characters"
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-[#08080A] px-3 text-center font-mono text-base tracking-widest text-[#F6F4EF] placeholder-[#F6F4EF]/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="c-pin" className="text-[#F6F4EF]/75 text-xs">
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
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-[#08080A] px-3 text-center font-mono text-2xl tracking-[0.45em] text-[#F6F4EF] placeholder-[#F6F4EF]/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
            />
          </div>

          <Button
            type="submit"
            disabled={login.isPending || !macComplete || !pinComplete}
            className="h-11 w-full rounded-xl bg-[#E5A93C] text-[#08080A] font-semibold hover:bg-[#F2C265]"
          >
            {login.isPending ? "Connexion…" : "Accéder à mon espace"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#F6F4EF]/50 hover:text-[#E5A93C] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au site Ciné Kin
          </Link>
        </div>
      </div>
    </div>
  );
}
