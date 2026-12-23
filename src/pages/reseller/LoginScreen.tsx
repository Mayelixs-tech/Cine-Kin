import { useState } from "react";
import { Link } from "react-router";
import { Store, ArrowLeft } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Logo from "@/components/Logo";

export default function LoginScreen() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const login = trpc.reseller.login.useMutation({
    onSuccess: async () => {
      await utils.reseller.me.invalidate();
    },
    onError: (e) => toast(e.message || "Connexion impossible", "error"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    login.mutate({ username: username.trim(), password });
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
            <Store className="h-3.5 w-3.5" />
            <span>Portail revendeur</span>
          </div>
        </div>

        <form onSubmit={submit} className="cine-card space-y-4 rounded-2xl p-6">
          <div className="space-y-2">
            <Label htmlFor="r-username" className="text-[#F6F4EF]/75 text-xs">
              Identifiant
            </Label>
            <Input
              id="r-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className="h-11 rounded-xl border-white/[0.12] bg-[#08080A] text-[#F6F4EF] focus-visible:ring-[#E5A93C]"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="r-password" className="text-[#F6F4EF]/75 text-xs">
              Mot de passe
            </Label>
            <Input
              id="r-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="h-11 rounded-xl border-white/[0.12] bg-[#08080A] text-[#F6F4EF] focus-visible:ring-[#E5A93C]"
            />
          </div>
          <Button
            type="submit"
            disabled={login.isPending || !username.trim() || !password}
            className="h-11 w-full rounded-xl bg-[#E5A93C] text-[#08080A] font-semibold hover:bg-[#F2C265]"
          >
            {login.isPending ? "Connexion…" : "Se connecter"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/revendeurs"
            className="inline-flex items-center gap-1.5 text-xs text-[#F6F4EF]/50 hover:text-[#E5A93C] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Découvrir le programme revendeur
          </Link>
        </div>
      </div>
    </div>
  );
}
