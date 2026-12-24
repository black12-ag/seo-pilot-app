/** Structured data as text that is safe inside a <script> element. */
export function jsonLd(data: Record<string, unknown>) {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
    /</g,
    "\\u003c",
  );
}

/** A schema.org breadcrumb trail, from the site's home down to the page. */
export function breadcrumbList(crumbs: { name: string; item: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      ...crumb,
    })),
  };
}
