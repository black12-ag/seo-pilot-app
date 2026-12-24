/** Structured data as text that is safe inside a <script> element. */
export function jsonLd(data: Record<string, unknown>) {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
    /</g,
    "\\u003c",
  );
}
