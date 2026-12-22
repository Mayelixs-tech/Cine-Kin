import { Helmet } from "react-helmet-async";
import { SITE_CONFIG } from "@/data/siteData";

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  ogImage?: string;
  ogType?: string;
  canonical?: string;
  noIndex?: boolean;
}

export default function SEO({
  title,
  description,
  keywords = "IPTV, abonnement IPTV, chaînes TV, streaming, 4K, Ciné Kin Premium, revendeur IPTV",
  ogImage = "/og-image.jpg",
  ogType = "website",
  canonical,
  noIndex = false,
}: SEOProps) {
  const siteName = SITE_CONFIG.name;
  const fullTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const pathname =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const canonicalUrl = canonical ?? `${SITE_CONFIG.siteUrl}${pathname}`;
  const absoluteOgImage = ogImage.startsWith("http")
    ? ogImage
    : `${SITE_CONFIG.siteUrl}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={siteName} />
      <meta name="robots" content={noIndex ? "noindex, nofollow" : "index, follow"} />

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:image" content={absoluteOgImage} />
      <meta property="og:locale" content="fr_FR" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={absoluteOgImage} />

      {/* Canonical */}
      <link rel="canonical" href={canonicalUrl} />
    </Helmet>
  );
}
