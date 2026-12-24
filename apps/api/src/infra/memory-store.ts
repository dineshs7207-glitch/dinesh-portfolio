/** Does the job of Redis inside one process, for running the site on one computer. Forgets everything on restart. */
export class MemoryStore {
  private readonly entries = new Map<string, { value: string; expires: number }>();

  get(key: string): string | null {
    const entry = this.entries.get(key);
    if (entry && entry.expires > Date.now()) return entry.value;
    this.entries.delete(key);
    return null;
  }

  set(key: string, value: string, ttlSeconds: number) {
    this.entries.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  }

  increment(key: string, windowSeconds: number): number {
    const count = Number(this.get(key) ?? 0) + 1;
    if (count === 1) this.set(key, '1', windowSeconds);
    else this.entries.get(key)!.value = String(count);
    return count;
  }
}
