import { configuredRelays } from "../src/network/config.ts";
export function contentSecurityPolicy(rawRelays?: string) {
  const relays = configuredRelays(rawRelays);
  return [
    "default-src 'none'",
    "script-src 'self'",
    "script-src-attr 'none'",
    // Fallback for engines before style-src-attr; modern engines keep blocks external.
    "style-src 'self' 'unsafe-inline'",
    "style-src-elem 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self'",
    "font-src 'self'",
    `connect-src 'self' ${relays.join(" ")}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-src 'none'",
    "worker-src 'none'",
    "media-src 'none'",
    "manifest-src 'none'",
  ].join("; ");
}
