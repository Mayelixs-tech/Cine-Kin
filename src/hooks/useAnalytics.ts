import { useEffect } from "react";
import { useLocation } from "react-router";

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() || "";

export function useAnalytics() {
  const location = useLocation();

  useEffect(() => {
    if (!GA_ID || typeof window === "undefined") return;
    window.gtag?.("config", GA_ID, {
      page_path: location.pathname + location.search,
    });
  }, [location]);
}

export function trackEvent(
  action: string,
  category?: string,
  label?: string,
  value?: number,
) {
  if (!GA_ID || typeof window === "undefined") return;
  window.gtag?.("event", action, {
    event_category: category,
    event_label: label,
    value,
  });
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}
