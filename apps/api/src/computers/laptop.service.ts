import { BadRequestException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { AdminService, type Caller } from '../admin/admin.service';
import { Opened } from '../admin/opened';
import { DatabaseService } from '../infra/database.service';

export const acts = ['address', 'open', 'click', 'double', 'right', 'type', 'key', 'scroll', 'switch', 'minimize', 'maximize', 'close', 'look', 'read'] as const;
export interface Act { act: (typeof acts)[number]; text?: string; key?: string; x?: number; y?: number; n?: number; amount?: number; sure?: boolean }
export interface Mark { n: number; name: string; x: number; y: number; w: number; h: number }
/** `asks`: nothing was done yet, because the owner has to say yes first. */
export interface Result { ok: boolean; problem?: string; asks?: 'press' | 'enter' | 'delete' | 'command' | 'password'; name?: string; text?: string; title?: string; marks?: Mark[] }
interface Order extends Act { id: string }

interface Line {
  laptop: string;
  name: string;
  heard: number;
  orders: Order[];
  /** Wakes the laptop's question for something to do. */
  wake?: () => void;
  results: Map<string, (result: Result) => void>;
  watchedUntil: number;
  picture?: Buffer;
  count: number;
  looking: Set<() => void>;
}

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_MS = 10 * 60_000;
const WRONG_CODES = 10;
const WAIT_MS = 25_000;
const GONE_MS = 40_000;
const WATCH_MS = 12_000;
const RESULT_MS = 20_000;
const MOST_ORDERS = 60;
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

/**
 * The line between the admin and the owner's laptop. The laptop calls here, and only while its owner has let Ziva in there.
 * From this side it can be used only by a session that has shown a passcode or a passkey once more.
 */
@Injectable()
export class LaptopService {
  private code?: { text: string; until: number; wrong: number };
  private line?: Line;
  readonly opened = new Opened(30 * 60_000, 'Show once more that it is you.');

  constructor(
    private readonly db: DatabaseService,
    private readonly admin: AdminService,
  ) {}

  // The owner's side

  private get now() {
    if (this.line && Date.now() - this.line.heard > GONE_MS) this.hangUp();
    return this.line;
  }
  async state(session: string) {
    const laptops = await this.db.query<{ id: string }>('SELECT id, name, created_at AS since, seen_at AS seen FROM laptops ORDER BY created_at');
    return { laptops: laptops.map((laptop) => ({ ...laptop, on: laptop.id === this.now?.laptop })), open: this.opened.has(session) };
  }
  newCode() {
    const text = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    this.code = { text, until: Date.now() + CODE_MS, wrong: 0 };
    return { code: `${text.slice(0, 4)}-${text.slice(4)}`, minutes: CODE_MS / 60_000 };
  }
  async remove(id: string) {
    await this.db.query('DELETE FROM laptops WHERE id::text = $1', [id]);
    if (this.line?.laptop === id) this.hangUp();
  }
  async openWithPasscode(passcode: string, session: string, caller: Caller) {
    await this.admin.confirm(passcode, caller);
    this.opened.keep(session);
  }
  async openWithKey(response: AuthenticationResponseJSON, session: string, caller: Caller) {
    const attempt = await this.admin.attempt('passkey', caller);
    await this.admin.checkKey(response);
    await this.admin.wasRight(attempt);
    this.opened.keep(session);
  }
  /** Also drops whatever has not been done yet. */
  close(session: string) {
    this.opened.close(session);
    if (this.line) {
      this.line.orders = [];
      this.line.watchedUntil = 0;
      this.line.picture = undefined;
    }
  }
  /** Why an order could not be given right now, if so. */
  async barrier(session: string): Promise<'none' | 'off' | 'locked' | undefined> {
    if (!this.now) return (await this.db.query('SELECT 1 FROM laptops LIMIT 1')).length ? 'off' : 'none';
    return this.opened.has(session) ? undefined : 'locked';
  }

  async do(act: Act, session: string, signal?: AbortSignal): Promise<Result> {
    this.opened.needs(session);
    const line = this.now;
    if (!line) return { ok: false, problem: 'off' };
    if (line.orders.length >= MOST_ORDERS) return { ok: false, problem: 'busy' };
    const order: Order = { ...act, id: randomUUID() };
    return new Promise((resolve) => {
      const end = (result: Result) => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', drop);
        line.results.delete(order.id);
        line.orders = line.orders.filter((other) => other !== order);
        resolve(result);
      };
      const drop = () => end({ ok: false, problem: 'stopped' });
      const timer = setTimeout(() => end({ ok: false, problem: 'late' }), RESULT_MS);
      signal?.addEventListener('abort', drop);
      line.results.set(order.id, end);
      line.orders.push(order);
      line.wake?.();
    });
  }

  /** The newest picture, as soon as there is one the asker has not seen. */
  async picture(after: number, session: string) {
    this.opened.needs(session);
    const line = this.now;
    if (!line) return;
    const watched = line.watchedUntil > Date.now();
    line.watchedUntil = Date.now() + WATCH_MS;
    if (!watched) line.wake?.();
    if (!line.picture || line.count <= after) await until((wake) => line.looking.add(wake), WATCH_MS - 4000, (wake) => line.looking.delete(wake));
    return line.picture && line.count > after ? { picture: line.picture, count: line.count } : undefined;
  }

  // The laptop's side

  async pair(code: string, name: string) {
    const right = this.code;
    if (!right || right.until < Date.now()) throw new BadRequestException('There is no code waiting. Make a new one in the admin.');
    if (sha(code.toUpperCase().replace(/[^A-Z0-9]/g, '')) !== sha(right.text)) {
      if (++right.wrong >= WRONG_CODES) this.code = undefined;
      throw new BadRequestException('That code is not right.');
    }
    this.code = undefined;
    const token = randomBytes(32).toString('base64url');
    await this.db.query('INSERT INTO laptops (name, token_hash) VALUES ($1, $2)', [name.trim() || 'My laptop', sha(token)]);
    return { token };
  }
  private async who(token?: string) {
    const [laptop] = token ? await this.db.query<{ id: string; name: string }>('UPDATE laptops SET seen_at = now() WHERE token_hash = $1 RETURNING id, name', [sha(token)]) : [];
    if (!laptop) throw new UnauthorizedException('This laptop is not connected to the admin.');
    return laptop;
  }

  /** "Here is what I did. What is next?" Answered when there is something, and otherwise after a while. */
  async next(token: string | undefined, results: { id: string; result: Result }[]) {
    const { id, name } = await this.who(token);
    if (this.line?.laptop !== id) {
      this.hangUp();
      this.line = { laptop: id, name, heard: Date.now(), orders: [], results: new Map(), watchedUntil: 0, count: Date.now(), looking: new Set() };
    }
    const { line } = this;
    line.heard = Date.now();
    for (const { id: order, result } of results) line.results.get(order)?.(result);
    line.wake?.(); // an older question that is still open would take the orders away with it
    const watch = () => line.watchedUntil > Date.now();
    const watched = watch() && !line.picture;
    if (!line.orders.length && !watched) await until((wake) => (line.wake = wake), WAIT_MS, (wake) => line.wake === wake && (line.wake = undefined));
    line.heard = Date.now();
    return { orders: line.orders.splice(0), watch: watch() };
  }
  async screen(token: string | undefined, picture: Buffer) {
    const { id } = await this.who(token);
    const { line } = this;
    if (line?.laptop !== id) throw new HttpException('Say hello first.', 409);
    const watch = line.watchedUntil > Date.now();
    if (watch) {
      line.picture = picture;
      line.count++;
      for (const wake of line.looking) wake();
    } else line.picture = undefined;
    return { watch };
  }
  async bye(token?: string) {
    const { id } = await this.who(token);
    if (this.line?.laptop === id) this.hangUp();
  }
  private hangUp() {
    const { line } = this;
    this.line = undefined;
    if (!line) return;
    for (const end of [...line.results.values()]) end({ ok: false, problem: 'off' });
    for (const wake of line.looking) wake();
    line.wake?.();
  }
}

/** Waits for a call of the function it hands out, but not for ever. */
function until(give: (wake: () => void) => void, ms: number, after: (wake: () => void) => void) {
  return new Promise<void>((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      after(wake);
      resolve();
    };
    const timer = setTimeout(wake, ms);
    give(wake);
  });
}
