import { getRequestIP } from '@tanstack/react-start/server'

// In-memory sliding-window rate limiter. Per-instance only — fine for a
// single-user app on one machine; swaps for a store later if needed.
const hits = new Map<string, number[]>()
let lastSweep = 0

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const ip = getRequestIP() ?? 'unknown'
  const bucket = `${key}:${ip}`
  const now = Date.now()

  // Evict fully-expired buckets so the map can't grow forever. Runs at most
  // once per windowMs — stale buckets belong to IPs we'll never touch again,
  // so filtering-on-read alone never removes them.
  if (now - lastSweep > windowMs) {
    for (const [k, ts] of hits) {
      if (ts.every((t) => now - t >= windowMs)) hits.delete(k)
    }
    lastSweep = now
  }

  const timestamps = (hits.get(bucket) ?? []).filter((t) => now - t < windowMs)

  if (timestamps.length >= max) {
    hits.set(bucket, timestamps)
    return false
  }

  timestamps.push(now)
  hits.set(bucket, timestamps)
  return true
}
