// Stable namespace preserves code derivation conventions and local migration.
// The network version is separate and may require all clients to reload.
// This is the sole legacy brand retained in application code; never render it.
export const WIRE_NAMESPACE = "entrelinhas";
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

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

/** Incomplete migration may still need the original slot when storage is full. */
export function readBrandValue(
  suffix: string,
  storage: Storage | null = browserStorage(),
) {
  if (!storage) return null;
  try {
    return (
      storage.getItem(`dizisso.${suffix}`) ??
      (storage.getItem("dizisso.migrated.v1") !== "true"
        ? storage.getItem(`${WIRE_NAMESPACE}.${suffix}`)
        : null)
    );
  } catch {
    return null;
  }
}
export function writeBrandValue(
  suffix: string,
  value: string,
  storage: Storage = window.localStorage,
) {
  try {
    storage.setItem(`dizisso.${suffix}`, value);
  } catch (error) {
    const legacy = `${WIRE_NAMESPACE}.${suffix}`;
    if (
      storage.getItem("dizisso.migrated.v1") === "true" ||
      storage.getItem(legacy) === null
    )
      throw error;
    // Replacing an existing slot avoids the extra full snapshot allocation.
    storage.setItem(legacy, value);
  }
}
export function removeBrandValue(
  suffix: string,
  storage: Storage = window.localStorage,
) {
  storage.removeItem(`dizisso.${suffix}`);
  storage.removeItem(`${WIRE_NAMESPACE}.${suffix}`);
}
