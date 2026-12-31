interface CacheEntry<T> {
  data: T;
  updatedAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
let inFlightMe: Promise<unknown> | null = null;

export function getCached<T>(key: string): T | undefined {
  return store.get(key)?.data as T | undefined;
}

export function setCached<T>(key: string, data: T): void {
  store.set(key, { data, updatedAt: Date.now() });
}

export function isCacheFresh(key: string, ttlMs = 30_000): boolean {
  const entry = store.get(key);
  if (!entry) return false;
  return Date.now() - entry.updatedAt < ttlMs;
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function clearAllCache(): void {
  store.clear();
  inFlightMe = null;
}

export async function getSharedMe<T = unknown>(force = false): Promise<T | null> {
  const key = "auth:me";
  if (!force && isCacheFresh(key, 60_000)) {
    return getCached<T>(key) ?? null;
  }
  if (!inFlightMe) {
    inFlightMe = fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setCached(key, data.user);
          return data.user;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inFlightMe = null;
      });
  }
  return (await inFlightMe) as T | null;
}
