import { WIRE_NAMESPACE } from "./compat";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
export type Sealed = { iv: string; body: string };
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const bytes = (value: string) =>
  Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
export const uid = () => crypto.randomUUID();

export function generateCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => alphabet[n % alphabet.length],
  ).join("");
}
export const normalizeCode = (code: string) =>
  code
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
export const formatCode = (code: string) =>
  `${code.slice(0, 4)} ${code.slice(4)}`;

export async function roomCrypto(code: string) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(`${WIRE_NAMESPACE}-room-v2`),
      iterations: 120000,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`${WIRE_NAMESPACE}-v2/${code}`),
  );
  const topic = Array.from(new Uint8Array(digest))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 40);
  return { key, topic: `${WIRE_NAMESPACE}/v2/${topic}` };
}
export async function makeIdentity(saved?: {
  privateKey: JsonWebKey;
  publicKey: JsonWebKey;
}) {
  if (saved)
    return {
      pair: {
        privateKey: await crypto.subtle.importKey(
          "jwk",
          saved.privateKey,
          { name: "ECDH", namedCurve: "P-256" },
          true,
          ["deriveBits"],
        ),
        publicKey: await crypto.subtle.importKey(
          "jwk",
          saved.publicKey,
          { name: "ECDH", namedCurve: "P-256" },
          true,
          [],
        ),
      },
      saved,
    };
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  return {
    pair,
    saved: {
      privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
      publicKey: await crypto.subtle.exportKey("jwk", pair.publicKey),
    },
  };
}
export async function sharedKey(
  privateKey: CryptoKey,
  publicJwk: JsonWebKey,
  code: string,
  context = "legacy",
): Promise<CryptoKey> {
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    publicJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256,
  );
  const material = await crypto.subtle.importKey("raw", bits, "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(code),
      info: encoder.encode(`${WIRE_NAMESPACE}-private-channel-v2/${context}`),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
/** Canonical coordinates: JWK ordering/optional metadata never change the pin. */
export async function fingerprint(key: JsonWebKey): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(JSON.stringify(["EC", "P-256", key.x, key.y])),
  );
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function seal(
  key: CryptoKey,
  value: unknown,
  context: string,
): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(context) },
    key,
    encoder.encode(JSON.stringify(value)),
  );
  return { iv: b64(iv), body: b64(new Uint8Array(body)) };
}
export async function unseal<T>(
  key: CryptoKey,
  value: Sealed,
  context: string,
): Promise<T> {
  if (
    !value ||
    typeof value.iv !== "string" ||
    typeof value.body !== "string" ||
    value.body.length > 96000
  )
    throw new Error("Pacote inválido");
  const raw = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytes(value.iv),
      additionalData: encoder.encode(context),
    },
    key,
    bytes(value.body),
  );
  return JSON.parse(decoder.decode(raw)) as T;
}
