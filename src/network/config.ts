export const PUBLIC_RELAYS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://test.mosquitto.org:8081/mqtt",
] as const;

/** Shared by the app and build policy; fail a misconfigured build explicitly. */
export function configuredRelays(raw?: string): string[] {
  if (raw === undefined) return [...PUBLIC_RELAYS];
  const values = [...new Set(raw.split(",").map((v) => v.trim()))];
  if (!values.length || values.length > 2)
    throw new Error("Configure um ou dois relays WSS.");
  return values.map((value) => {
    if (!value || /[\s;'"<>*]/.test(value))
      throw new Error("Endereço de relay inválido.");
    const url = new URL(value);
    if (
      url.protocol !== "wss:" ||
      !url.hostname ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error("Use relay WSS sem credenciais, query ou fragmento.");
    return url.href;
  });
}
