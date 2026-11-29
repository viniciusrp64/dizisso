// Stable protocol identifiers preserve existing invitations and encrypted rooms.
// This is the sole legacy brand retained in application code; never render it.
export const WIRE_NAMESPACE = "entrelinhas";

/** Copy local recovery data to the new brand without deleting old-version data. */
export function migrateBrandStorage(storage?: Storage) {
  try {
    const target = storage ?? window.localStorage;
    if (target.getItem("dizisso.migrated.v1") === "true") return;
    const prefix = `${WIRE_NAMESPACE}.`;
    const keys = Array.from({ length: target.length }, (_, i) =>
      target.key(i),
    ).filter((key): key is string => !!key && key.startsWith(prefix));
    for (const key of keys) {
      const destination = `dizisso.${key.slice(prefix.length)}`;
      if (target.getItem(destination) === null) {
        const value = target.getItem(key);
        if (value !== null) target.setItem(destination, value);
      }
    }
    target.setItem("dizisso.migrated.v1", "true");
  } catch {
    // Blocked/quota-exceeded storage must not prevent the landing page opening.
  }
}
