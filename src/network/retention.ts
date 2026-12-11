import {
  readBrandValue,
  writeBrandValue,
  removeBrandValue,
  WIRE_NAMESPACE,
  browserStorage,
} from "./compat";
export type Retention = { createdAt: number; lastUsedAt: number };
export const RETENTION = {
  idleMs: 7 * 86400_000,
  absoluteMs: 30 * 86400_000,
} as const;
export type Recoverable = { retention?: Retention };
export function expired(value: Recoverable, now = Date.now()) {
  const t = value.retention;
  if (!t) return false; // Legacy records receive one documented grace period.
  return (
    !Number.isSafeInteger(t.createdAt) ||
    !Number.isSafeInteger(t.lastUsedAt) ||
    t.createdAt < 0 ||
    t.lastUsedAt < t.createdAt ||
    t.lastUsedAt > now + 300_000 ||
    now - t.createdAt >= RETENTION.absoluteMs ||
    now - t.lastUsedAt >= RETENTION.idleMs
  );
}
export function localKeys(storage: Storage) {
  return Array.from({ length: storage.length }, (_, i) =>
    storage.key(i),
  ).filter((key): key is string => !!key);
}
export function discardRecord(suffix: string, storage: Storage) {
  removeBrandValue(suffix, storage);
}
export function storeRecord<T extends Recoverable>(
  suffix: string,
  value: T,
  storage: Storage,
  now = Date.now(),
) {
  try {
    if (expired(value, now)) {
      discardRecord(suffix, storage);
      return false;
    }
    value.retention ??= { createdAt: now, lastUsedAt: now };
    value.retention.lastUsedAt = now;
    const json = JSON.stringify(value);
    writeBrandValue(suffix, json, storage);
    // Align compatibility copies so a quota fallback cannot restore an older lifetime.
    const legacy = `${WIRE_NAMESPACE}.${suffix}`;
    if (storage.getItem(legacy) !== null) {
      try {
        storage.setItem(legacy, json);
      } catch {
        storage.removeItem(legacy);
      }
    }
    return true;
  } catch {
    return false;
  }
}
export function loadRecord<T extends Recoverable>(
  suffix: string,
  guard: (v: unknown) => v is T,
  storage: Storage,
  now = Date.now(),
): T | null {
  try {
    const raw = readBrandValue(suffix, storage);
    if (raw === null) return null;
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      discardRecord(suffix, storage);
      return null;
    }
    if (!guard(value) || expired(value, now)) {
      discardRecord(suffix, storage);
      return null;
    }
    if (!value.retention && !storeRecord(suffix, value, storage, now)) {
      // Unknown-age data without space for an expiry stamp must not live forever.
      discardRecord(suffix, storage);
      return null;
    }
    return value;
  } catch {
    return null;
  }
}
/** No localStorage.clear(): other projects can share this GitHub Pages origin. */
export function eraseLocalData(
  storage: Storage | null = browserStorage(),
  notify = true,
) {
  if (!storage) return false;
  try {
    for (const key of localKeys(storage))
      if (key.startsWith("dizisso.") || key.startsWith(`${WIRE_NAMESPACE}.`))
        storage.removeItem(key);
    if (notify) {
      try {
        storage.setItem("dizisso.erase.v1", String(Date.now()));
        storage.removeItem("dizisso.erase.v1");
      } catch {
        // A origem pode estar sem espaço mesmo após apagar os dados do jogo.
      }
    }
    return true;
  } catch {
    return false;
  }
}
