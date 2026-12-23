import { Link, useSearchParams } from "react-router";
import { FiAlertCircle, FiKey, FiLogIn } from "react-icons/fi";
import Logo from "@/components/Logo";
import SEO from "@/components/SEO";

export default function Login() {
  const [searchParams] = useSearchParams();
  const oauthCancelled = searchParams.get("oauth") === "cancelled";

  return (
    <div className="min-h-screen bg-[#08080A] flex items-center justify-center px-6">
      <SEO
        title="Connexion Admin"
        description="Connectez-vous au panneau d'administration Ciné Kin Premium"
        noIndex
      />

      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Logo size={48} variant="full" className="justify-center mb-6" />
          <h1 className="font-display font-bold text-2xl text-white mb-2">
            Espace Admin
          </h1>
          <p className="text-white/70 text-sm">
            Connectez-vous pour accéder au panneau d'administration
          </p>
        </div>

        {oauthCancelled && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300"
          >
            <FiAlertCircle className="w-4 h-4 shrink-0" />
            <span>La connexion OAuth a été annulée. Vous pouvez réessayer ou utiliser le mot de passe administrateur.</span>
          </div>
        )}

        <div className="border border-white/[0.08] rounded-2xl p-8 bg-white/[0.02] space-y-3">
          <Link
            to="/admin"
            className="w-full py-3.5 bg-[#E5A93C] text-[#08080A] font-semibold rounded-xl hover:bg-[#F2C265] transition-all flex items-center justify-center gap-2.5 text-sm"
          >
            <FiKey className="w-4 h-4" />
            Connexion par mot de passe
          </Link>

          <a
            href="/api/oauth/start"
            className="w-full py-3.5 bg-white/[0.04] border border-white/10 text-white/85 font-medium rounded-xl hover:bg-white/[0.08] transition-all flex items-center justify-center gap-2.5 text-sm"
          >
            <FiLogIn className="w-4 h-4" />
            Se connecter avec Kimi (OAuth)
          </a>

          <p className="text-white/60 text-xs text-center pt-2">
            Authentification sécurisée
          </p>
        </div>

        <div className="text-center mt-6">
          <Link
            to="/"
            className="text-white/65 hover:text-[#E5A93C] text-sm transition-colors"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
