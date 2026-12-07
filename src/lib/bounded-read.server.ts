/** Private isolate-local read cache, not an authorization boundary. Authorize before calling. */
export function createBoundedReader(maxEntries = 256, maxConcurrent = 8, missesPerMinute = 120) {
  const cache = new Map<string, { until: number; value: unknown }>();
  const pending = new Map<string, Promise<unknown>>();
  let windowStart = 0, misses = 0;
  return async function read<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = cache.get(key);
    if (hit && hit.until > now) return structuredClone(hit.value) as T;
    cache.delete(key);
    const running = pending.get(key);
    if (running) return structuredClone(await running) as T;
    if (now - windowStart >= 60_000) { windowStart = now; misses = 0; }
    if (pending.size >= maxConcurrent || misses >= missesPerMinute) throw new Error('資料服務繁忙，請稍後再試');
    misses++;
    const work = Promise.resolve().then(load);
    pending.set(key, work);
    try {
      const value = await work;
      if (cache.size >= maxEntries) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, { until: Date.now() + ttl, value: structuredClone(value) });
      return structuredClone(value);
    } finally { pending.delete(key); }
  };
}
export const boundedRead = createBoundedReader();