export type PayablePlanType = "client" | "reseller";

export interface PayablePlan {
  id: string;
  type: PayablePlanType;
  name: string;
  designation: string;
  priceUsd: number;
  priceLabel: string;
  summary: string;
}

/**
 * Authoritative catalog of plans eligible for online payment.
 * Used on the server to compute exact checkout amounts (never trust client-sent
 * amounts) and on the frontend to gate online checkout vs WhatsApp-only flows.
 */
export const PAYABLE_PLANS: readonly PayablePlan[] = [
  {
    id: "1month",
    type: "client",
    name: "1 mois",
    designation: "Cine Kin Premium - Abonnement 1 mois (1 ecran)",
    priceUsd: 10,
    priceLabel: "10 $",
    summary: "1 mois · 1 écran",
  },
  {
    id: "3months",
    type: "client",
    name: "3 mois",
    designation: "Cine Kin Premium - Abonnement 3 mois (1 ecran)",
    priceUsd: 25,
    priceLabel: "25 $",
    summary: "3 mois · 1 écran",
  },
  {
    id: "6months",
    type: "client",
    name: "6 mois",
    designation: "Cine Kin Premium - Abonnement 6 mois (1 ecran)",
    priceUsd: 45,
    priceLabel: "45 $",
    summary: "6 mois · 1 écran",
  },
  {
    id: "12months-1screen",
    type: "client",
    name: "12 mois (1 écran)",
    designation: "Cine Kin Premium - Abonnement 12 mois (1 ecran)",
    priceUsd: 70,
    priceLabel: "70 $",
    summary: "12 mois · 1 écran",
  },
  {
    id: "12months-2screens",
    type: "client",
    name: "12 mois (2 écrans)",
    designation: "Cine Kin Premium - Abonnement 12 mois (2 ecrans)",
    priceUsd: 120,
    priceLabel: "120 $",
    summary: "12 mois · 2 écrans",
  },
  {
    id: "starter",
    type: "reseller",
    name: "Pack Revendeur Starter",
    designation: "Cine Kin Premium - Pack Revendeur Starter (20 codes)",
    priceUsd: 199,
    priceLabel: "199 $",
    summary: "20 codes revendeur",
  },
  {
    id: "business",
    type: "reseller",
    name: "Pack Revendeur Business",
    designation: "Cine Kin Premium - Pack Revendeur Business (50 codes)",
    priceUsd: 449,
    priceLabel: "449 $",
    summary: "50 codes revendeur",
  },
  {
    id: "pro",
    type: "reseller",
    name: "Pack Revendeur Pro",
    designation: "Cine Kin Premium - Pack Revendeur Pro (100 codes)",
    priceUsd: 849,
    priceLabel: "849 $",
    summary: "100 codes revendeur",
  },
  {
    id: "vip",
    type: "reseller",
    name: "Pack Revendeur VIP",
    designation: "Cine Kin Premium - Pack Revendeur VIP (500 codes)",
    priceUsd: 3999,
    priceLabel: "3 999 $",
    summary: "500 codes revendeur",
  },
] as const;

export type PaymentProviderName = "optgateway" | "cinetpay";

export const DEFAULT_USD_TO_CDF_RATE = 2400;
export const CINETPAY_MAX_AMOUNT = 2_500_000;
export const OPTGATEWAY_MAX_USD = 5_000;
export const OPTGATEWAY_MAX_CDF = 1_000_000;

export interface ResolvedCheckoutCharge {
  amount: number;
  currency: "USD" | "CDF";
  convertedFromUsd: boolean;
  rateUsed: number | null;
  exceedsMaxAmount: boolean;
  /** @deprecated Alias kept for backwards compatibility; prefer `exceedsMaxAmount`. */
  exceedsCinetPayMax: boolean;
}

export function convertUsdToCdf(
  priceUsd: number,
  usdToCdfRate = DEFAULT_USD_TO_CDF_RATE
): number {
  return Math.round(priceUsd * usdToCdfRate);
}

/**
 * Computes the exact integer amount and currency to charge on the active
 * payment provider (`optgateway` or `cinetpay`) according to its configured
 * settlement currency (`USD` or `CDF`) and single-transaction limits.
 */
export function resolveCheckoutCharge(
  plan: PayablePlan,
  options: {
    currency?: "USD" | "CDF";
    usdToCdfRate?: number;
    provider?: PaymentProviderName;
  } = {}
): ResolvedCheckoutCharge {
  const rate = options.usdToCdfRate ?? DEFAULT_USD_TO_CDF_RATE;
  const provider = options.provider ?? "optgateway";

  if (options.currency === "CDF") {
    const amountCdf = convertUsdToCdf(plan.priceUsd, rate);
    const maxCdf =
      provider === "optgateway" ? OPTGATEWAY_MAX_CDF : CINETPAY_MAX_AMOUNT;
    const exceeds = amountCdf > maxCdf;
    return {
      amount: amountCdf,
      currency: "CDF",
      convertedFromUsd: true,
      rateUsed: rate,
      exceedsMaxAmount: exceeds,
      exceedsCinetPayMax: exceeds,
    };
  }

  const maxUsd =
    provider === "optgateway" ? OPTGATEWAY_MAX_USD : CINETPAY_MAX_AMOUNT;
  const exceeds = plan.priceUsd > maxUsd;
  return {
    amount: plan.priceUsd,
    currency: "USD",
    convertedFromUsd: false,
    rateUsed: null,
    exceedsMaxAmount: exceeds,
    exceedsCinetPayMax: exceeds,
  };
}

export function findPayablePlan(
  type: PayablePlanType,
  planId: string
): PayablePlan | undefined {
  return PAYABLE_PLANS.find(plan => plan.type === type && plan.id === planId);
}

export function isPayablePlan(type: PayablePlanType, planId: string): boolean {
  return Boolean(findPayablePlan(type, planId));
}
