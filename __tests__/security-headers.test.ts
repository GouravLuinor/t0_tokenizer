import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import {
  buildSecurityHeaders,
  cloudflareHeadersFile,
  EXTENSIONLESS_PNGS,
  UTF8_TEXT_FILES,
} from "../security-headers";

/**
 * Production has no Node server: Cloudflare serves out/_headers, written by
 * scripts/write-cf-headers.mjs from cloudflareHeadersFile(buildSecurityHeaders(false)).
 */
describe("static export config", () => {
  it("exports static files", () => {
    expect(nextConfig.output).toBe("export");
    expect(nextConfig.typescript?.ignoreBuildErrors).toBe(false);
  });
});

describe("Cloudflare _headers file (what production serves)", () => {
  const shipped = buildSecurityHeaders(false);
  const file = cloudflareHeadersFile(shipped);
  const lines = file.split("\n");

  it("ships a CSP and never 'unsafe-eval'", () => {
    expect(shipped.some(({ key }) => key === "Content-Security-Policy")).toBe(true);
    expect(file).not.toContain("unsafe-eval");
  });

  it("puts every security header on every path", () => {
    expect(lines[0]).toBe("/*");
    for (const { key, value } of shipped) {
      expect(lines).toContain(`  ${key}: ${value}`);
    }
  });

  it("matches the dev list apart from 'unsafe-eval'", () => {
    const dev = buildSecurityHeaders(true).map(({ key, value }) => ({
      key,
      value: value.replace(" 'unsafe-eval'", ""),
    }));
    expect(dev).toEqual(shipped);
  });

  it("keeps every line within Cloudflare's 2,000-character limit", () => {
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(2000);
  });

  it("caches only content-hashed build files as immutable", () => {
    const at = lines.indexOf("/_next/static/*");
    expect(at).toBeGreaterThan(0);
    expect(lines[at + 1]).toBe(
      "  Cache-Control: public, max-age=31536000, immutable"
    );
    expect(file.match(/immutable/g)).toHaveLength(1);
  });

  it("types the extensionless generated images as PNG", () => {
    expect([...EXTENSIONLESS_PNGS]).toEqual(["/icon", "/tools/tokencraft/opengraph-image"]);
    for (const path of EXTENSIONLESS_PNGS) {
      const at = lines.indexOf(path);
      expect(at, `no _headers rule for ${path}`).toBeGreaterThan(0);
      expect(lines[at + 1]).toBe("  Content-Type: image/png");
    }
  });

  it("declares UTF-8 on the plain-text files", () => {
    for (const path of UTF8_TEXT_FILES) {
      const at = lines.indexOf(path);
      expect(at, `no _headers rule for ${path}`).toBeGreaterThan(0);
      expect(lines[at + 1]).toBe("  Content-Type: text/plain; charset=utf-8");
    }
  });
});
