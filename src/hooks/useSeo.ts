import { useEffect } from "react";

interface SeoOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  noindex?: boolean;
}

const SITE_ORIGIN =
  typeof window !== "undefined" && window.location?.origin
    ? window.location.origin
    : "https://www.bsrikar.com";
const CANONICAL_HOST = "www.bsrikar.com";

const JSON_LD_ID = "page-jsonld";

function setMeta(name: string, content: string, attr: "name" | "property" = "name") {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function useSeo({ title, description, canonicalPath, jsonLd, noindex }: SeoOptions) {
  useEffect(() => {
    document.title = title;
    setMeta("description", description);
    // Force noindex on non-canonical hosts (lovable.app preview/published, apex bsrikar.com)
    // to prevent duplicate URLs from being indexed alongside www.bsrikar.com.
    const onCanonicalHost =
      typeof window === "undefined" || window.location.hostname === CANONICAL_HOST;
    const effectiveNoindex = noindex || !onCanonicalHost;
    setMeta("robots", effectiveNoindex ? "noindex, nofollow" : "index, follow");

    setMeta("og:title", title, "property");
    setMeta("og:description", description, "property");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);

    const path = canonicalPath ?? (typeof window !== "undefined" ? window.location.pathname : "/");
    const href = `${SITE_ORIGIN}${path}`;
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = href;
    setMeta("og:url", href, "property");

    // JSON-LD
    document.getElementById(JSON_LD_ID)?.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = JSON_LD_ID;
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => {
      document.getElementById(JSON_LD_ID)?.remove();
    };
  }, [title, description, canonicalPath, jsonLd, noindex]);
}
