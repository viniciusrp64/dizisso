import { expect, it } from "vitest";
import { contentSecurityPolicy } from "../../config/security";
import { configuredRelays, PUBLIC_RELAYS } from "../../src/network/config";
it("restringe código e recursos e usa exatamente os relays configurados no build", () => {
  const policy = contentSecurityPolicy();
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("script-src 'self'; script-src-attr 'none'");
  expect(policy).not.toContain("unsafe-eval");
  expect(policy).not.toContain("blob:");
  expect(policy).not.toContain("data:");
  expect(policy).not.toContain("ws://");
  for (const relay of PUBLIC_RELAYS) expect(policy).toContain(relay);
  const custom = contentSecurityPolicy("wss://relay.example.invalid/mqtt");
  expect(custom).toContain(
    "connect-src 'self' wss://relay.example.invalid/mqtt",
  );
  for (const relay of PUBLIC_RELAYS) expect(custom).not.toContain(relay);
});
it("configuração não aceita injetar diretivas, curingas, credenciais ou relaxar TLS", () => {
  for (const value of [
    "",
    "ws://127.0.0.1:1234/mqtt",
    "https://relay.example.invalid/mqtt",
    "wss://u:p@relay.example.invalid/mqtt",
    "wss://relay.example.invalid/mqtt?token=fixture",
    "wss://relay.example.invalid/mqtt#fragment",
    "wss://relay.example.invalid/mqtt; script-src *",
    "wss://*.example.invalid/mqtt",
    "wss://a.invalid/mqtt,wss://b.invalid/mqtt,wss://c.invalid/mqtt",
  ]) {
    expect(() => configuredRelays(value)).toThrow();
    expect(() => contentSecurityPolicy(value)).toThrow();
  }
  expect(
    configuredRelays(" wss://a.invalid/mqtt, wss://a.invalid/mqtt "),
  ).toEqual(["wss://a.invalid/mqtt"]);
});
