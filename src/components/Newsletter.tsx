import { useState } from "react";
import { FiMail, FiCheck, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import { trpc } from "@/providers/trpc";
import ScrollReveal from "./ScrollReveal";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const subscribe = trpc.newsletter.subscribe.useMutation({
    onSuccess: (res) => {
      setErrorMessage(null);
      setStatusMessage(
        res.alreadySubscribed
          ? "Cette adresse est déjà inscrite à notre newsletter."
          : "Merci pour votre inscription !",
      );
      setEmail("");
    },
    onError: (err) => {
      setStatusMessage(null);
      setErrorMessage(
        err.message || "Impossible d'enregistrer votre inscription pour le moment.",
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || subscribe.isPending) return;
    setErrorMessage(null);
    subscribe.mutate({ email: trimmed });
  };

  return (
    <section className="relative py-20 bg-[#101215] border-t border-white/[0.06]">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <ScrollReveal>
          <div className="cine-card rounded-2xl p-8 sm:p-12 text-center relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96"
              style={{
                background:
                  "radial-gradient(ellipse, rgba(200,170,110,0.12) 0%, transparent 70%)",
              }}
            />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#C8AA6E] mb-3">
                <FiMail className="w-3.5 h-3.5" />
                <span>Newsletter Ciné Kin</span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#F6F4EF] tracking-[-0.02em] mb-3">
                Offres privées et nouveautés 4K
              </h2>
              <p className="text-[#F6F4EF]/65 text-sm sm:text-base mb-8 max-w-lg mx-auto">
                Recevez nos promotions saisonnières et l'ajout des nouvelles chaînes sport et cinéma.
              </p>

              {statusMessage ? (
                <div
                  role="status"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-5 py-3 text-emerald-400"
                >
                  <FiCheck className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-medium">{statusMessage}</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
                >
                  <input
                    type="email"
                    required
                    aria-label="Votre adresse e-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    disabled={subscribe.isPending}
                    className="flex-1 px-4 py-3.5 bg-[#0A0B0D] border border-white/[0.12] rounded-xl text-[#F6F4EF] placeholder-[#F6F4EF]/35 focus:outline-none focus:border-[#C8AA6E] transition-colors text-sm disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={subscribe.isPending}
                    className="btn-gold px-6 py-3.5 rounded-xl text-sm disabled:opacity-60"
                  >
                    {subscribe.isPending ? "Envoi…" : "S'inscrire"}
                    <FiArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-3 flex items-center justify-center gap-1.5 text-red-400 text-xs"
                >
                  <FiAlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <p className="text-[#F6F4EF]/40 text-xs mt-4">
                Aucun spam. Désinscription en un clic.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
