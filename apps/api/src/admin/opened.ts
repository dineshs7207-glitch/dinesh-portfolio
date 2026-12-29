import { ForbiddenException } from '@nestjs/common';
import { createHash } from 'node:crypto';

/** What a signed-in owner has to open once more. Kept in memory, for one session, and closed after a quiet while. */
export class Opened {
  private readonly until = new Map<string, number>();
  constructor(
    private readonly quietMs: number,
    private readonly locked: string,
  ) {}

  private name(session: string) {
    return createHash('sha256').update(session).digest('hex');
  }
  keep(session: string) {
    const now = Date.now();
    for (const [old, until] of this.until) if (until < now) this.until.delete(old);
    this.until.set(this.name(session), now + this.quietMs);
  }
  has(session: string) {
    return (this.until.get(this.name(session)) ?? 0) > Date.now();
  }
  needs(session: string) {
    if (!this.has(session)) throw new ForbiddenException(this.locked);
    this.keep(session);
  }
  close(session: string) {
    this.until.delete(this.name(session));
  }
  closeAll() {
    this.until.clear();
  }
}
