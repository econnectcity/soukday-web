import DOMPurify from "isomorphic-dompurify";

/**
 * Sanitizes CMS / product / blog HTML snippets before rendering with
 * dangerouslySetInnerHTML so stored XSS payloads are stripped cleanly.
 */
export function sanitizeHtml(html) {
  if (!html) return "";
  return DOMPurify.sanitize(String(html), {
    USE_PROFILES: { html: true },
  });
}
