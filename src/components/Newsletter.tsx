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
    <section className="relative py-20 bg-[#111d32]/30">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 text-center">
        <ScrollReveal>
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-white/[0.08] bg-white/[0.02] mb-6">
            <FiMail className="w-4 h-4 text-[#8ba26f]" />
            <span className="text-sm text-white/70">Newsletter</span>
          </div>
          <h2 className="font-display font-bold text-3xl text-white mb-3">
            Restez <span className="text-[#6b7c5c]">informé</span>
          </h2>
          <p className="text-white/70 text-base mb-8 max-w-lg mx-auto font-light">
            Inscrivez-vous pour recevoir nos offres exclusives, les nouveautés chaînes et les promotions spéciales.
          </p>

          {statusMessage ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 text-[#8ba26f]"
            >
              <FiCheck className="w-5 h-5" />
              <span className="text-base font-medium">{statusMessage}</span>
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
                className="flex-1 px-4 py-3.5 bg-white/[0.04] border border-white/10 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-[#6b7c5c] transition-all text-base disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={subscribe.isPending}
                className="px-6 py-3.5 bg-[#5a6b4e] text-white font-semibold rounded-xl hover:bg-[#4d5d42] transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-60"
              >
                <FiArrowRight className="w-4 h-4" />
                {subscribe.isPending ? "Envoi…" : "S'inscrire"}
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

          <p className="text-white/60 text-xs mt-4">
            Aucun spam. Désinscription à tout moment.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
