import { useState } from "react";
import { Link } from "react-router";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Logo from "@/components/Logo";

export default function AdminLogin() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [password, setPassword] = useState("");

  const login = trpc.auth.adminLogin.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
    },
    onError: (e) => toast(e.message || "Connexion impossible", "error"),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    login.mutate({ password });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0B0D] px-6 relative overflow-hidden">
      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size={36} variant="full" className="mb-5" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#738564]/16 border border-[#8A9E79]/30 px-3 py-1 text-xs font-medium text-[#A5B796]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Administration</span>
          </div>
        </div>

        <form onSubmit={submit} className="cine-card space-y-5 rounded-2xl p-6">
          <div className="space-y-2">
            <Label htmlFor="admin-password" className="text-white/70 text-xs">
              Mot de passe administrateur
            </Label>
            <Input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="h-11 rounded-xl border-white/[0.12] bg-[#0A0B0D] text-white focus-visible:ring-[#C8AA6E]"
            />
          </div>
          <Button
            type="submit"
            disabled={login.isPending || !password}
            className="h-11 w-full rounded-xl bg-white text-[#0A0B0D] font-semibold hover:bg-[#ECECE8]"
          >
            {login.isPending ? "Connexion…" : "Se connecter"}
          </Button>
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
