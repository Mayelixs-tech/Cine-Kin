import { Link } from "react-router";
import { ArrowLeft, ArrowRight, ListVideo, ShieldCheck, Store } from "lucide-react";
import Logo from "@/components/Logo";
import SEO from "@/components/SEO";

const PORTALS = [
  {
    to: "/espace-client",
    icon: ListVideo,
    badge: "Client · TV & Mobile",
    title: "Gérer mes playlists",
    description:
      "Connectez-vous avec l'adresse MAC et le PIN de votre application Ciné Kin Player pour ajouter vos playlists M3U / Xtream et gérer votre contrôle parental.",
    cta: "Ouvrir mes playlists",
  },
  {
    to: "/revendeur",
    icon: Store,
    badge: "Partenaire",
    title: "Espace Revendeur",
    description:
      "Activez les licences de vos clients en temps réel, suivez votre solde de crédits et consultez l'historique complet de vos activations.",
    cta: "Connexion revendeur",
  },
  {
    to: "/admin",
    icon: ShieldCheck,
    badge: "Direction",
    title: "Administration",
    description:
      "Pilotez les commandes, les paiements OPTGateway, les appareils actifs, les comptes revendeurs et la newsletter Ciné Kin Premium.",
    cta: "Connexion administrateur",
  },
] as const;

export default function Login() {
  return (
    <div className="min-h-screen bg-[#0A0B0D] px-5 py-16 flex flex-col items-center justify-center">
      <SEO
        title="Connexion — Ciné Kin Premium"
        description="Accédez à votre espace Playlists, Revendeur ou Administration Ciné Kin Premium."
        noIndex
      />

      <div className="w-full max-w-4xl">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex justify-center mb-5" aria-label="Accueil Ciné Kin Premium">
            <Logo size={40} variant="full" />
          </Link>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white">
            Choisissez votre espace
          </h1>
          <p className="mt-2 text-sm sm:text-base text-white/60 max-w-xl mx-auto">
            Accédez à la gestion de vos playlists Ciné Kin Player, à votre compte partenaire revendeur ou au panneau d&apos;administration.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {PORTALS.map((portal) => (
            <Link
              key={portal.to}
              to={portal.to}
              className="group cine-card flex flex-col justify-between rounded-2xl p-6 transition-all hover:border-[#C8AA6E]/45 hover:bg-white/[0.04]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#738564]/16 border border-[#8A9E79]/30 text-[#C8AA6E]">
                    <portal.icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] font-medium text-white/65">
                    {portal.badge}
                  </span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white group-hover:text-[#DEC696] transition-colors">
                  {portal.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/55">
                  {portal.description}
                </p>
              </div>

              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white group-hover:text-[#C8AA6E] transition-colors">
                <span>{portal.cta}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à l&apos;accueil Ciné Kin
          </Link>
        </div>
      </div>
    </div>
  );
}
