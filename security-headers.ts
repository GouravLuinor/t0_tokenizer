// The one source of the security headers. Production is a static export served
// by Cloudflare Workers static assets, which reads them from out/_headers
// (written by scripts/write-cf-headers.mjs); `next dev` serves the same list
// through next.config.ts headers(). __tests__ pin all of them together.

/**
 * Content-Security-Policy enforcing the "100% client-side" promise:
 * the only outbound endpoint is OpenRouter's public pricing API.
 * `unsafe-eval` is dev-only (React refresh); `unsafe-inline` on styles is
 * required by Next.js runtime style injection.
 */

export type SecurityHeader = { key: string; value: string };

export function buildSecurityHeaders(isDev: boolean): SecurityHeader[] {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://openrouter.ai https://*.supabase.co wss://*.supabase.co https://cloudflareinsights.com",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
  ];
}

/** The headers for the current environment: dev adds 'unsafe-eval' for HMR. */
export const securityHeaders = buildSecurityHeaders(
  process.env.NODE_ENV !== "production"
);

/**
 * Next exports the generated images (/icon and the tool page's share card) as files with no
 * extension, so Cloudflare cannot tell their type and sends none; with
 * `nosniff` a browser may then refuse them. All are PNG (`contentType` in
 * their app/ route files). scripts/write-cf-headers.mjs fails the build if any
 * is missing from out/.
 */
export const EXTENSIONLESS_PNGS = ["/icon", "/tools/tokencraft/opengraph-image"] as const;

/**
 * Plain-text files whose text is not all ASCII (dashes, the rupee sign).
 * Cloudflare sends `text/plain` with no charset, which some browsers read as
 * Windows-1252 and show as garbage; declare UTF-8 explicitly.
 */
export const UTF8_TEXT_FILES = ["/robots.txt", "/llms.txt"] as const;

/**
 * The body of Cloudflare's `_headers` file: the security headers on every
 * path, a one-year immutable cache for Next's content-hashed build files, the
 * PNG type for the extensionless images and UTF-8 for the text files.
 */
export function cloudflareHeadersFile(
  headers: readonly SecurityHeader[]
): string {
  return [
    "/*",
    ...headers.map(({ key, value }) => `  ${key}: ${value}`),
    "",
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    ...EXTENSIONLESS_PNGS.flatMap((path) => [
      path,
      "  Content-Type: image/png",
      "",
    ]),
    ...UTF8_TEXT_FILES.flatMap((path) => [
      path,
      "  Content-Type: text/plain; charset=utf-8",
      "",
    ]),
  ].join("\n");
}
