import { BadRequestException, ConflictException, HttpException, Injectable, Logger, OnApplicationBootstrap, UnauthorizedException } from '@nestjs/common';
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
  type AuthenticationResponseJSON, type AuthenticatorTransport, type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { AppConfig } from '../config';
import { DatabaseService } from '../infra/database.service';
import { deviceOf } from '../infra/device';
import { GeoService, placeName } from '../infra/geo.service';
import { AlertService } from './alert.service';

export interface Caller {
  address: string;
  agent: string;
}
export type Way = 'setup' | 'passcode' | 'passkey' | 'vault' | 'vault-key';

const SESSION_DAYS = 14;
const IDLE_HOURS = 72;
/** Wrong tries allowed in a quarter of an hour, from one address and from everywhere together. */
const TRIES = 5;
const TRIES_TOGETHER = 40;
const CHALLENGE_MS = 5 * 60_000;
const COST: ScryptOptions = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const derive = (passcode: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) => scrypt(passcode.normalize('NFKC'), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))));
async function hashOf(passcode: string) {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}.${(await derive(passcode, salt)).toString('base64')}`;
}
async function matches(passcode: string, hash: string) {
  const [salt, key] = hash.split('.').map((part) => Buffer.from(part, 'base64'));
  return timingSafeEqual(await derive(passcode, salt), key);
}

@Injectable()
export class AdminService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminService.name);
  /** Needed once, to choose the passcode. Only somebody who can read the server's log can see it. */
  private setupCode?: string;
  private readonly challenges = new Map<string, number>();

  constructor(
    private readonly db: DatabaseService,
    private readonly geo: GeoService,
    private readonly config: AppConfig,
    private readonly alerts: AlertService,
  ) {}

  async onApplicationBootstrap() {
    await this.db.query('DELETE FROM sessions WHERE expires_at < now()');
    await this.db.query("DELETE FROM sign_ins WHERE at < now() - interval '90 days'");
    if (await this.owner()) return;
    this.setupCode = Array.from({ length: 12 }, (_, i) => (i && i % 4 === 0 ? '-' : '') + LETTERS[randomInt(LETTERS.length)]).join('');
    this.logger.warn(`The admin has no owner yet. Open ${this.config.siteUrl.origin}/adminlogin and use this setup code: ${this.setupCode}`);
  }

  private async owner() {
    return (await this.db.query<{ passcode_hash: string }>('SELECT passcode_hash FROM owner'))[0];
  }

  async state(token?: string) {
    const [owner, session, keys] = await Promise.all([this.owner(), this.session(token), this.db.query<{ n: number }>('SELECT count(*)::int AS n FROM passkeys')]);
    return { ready: !!owner, signedIn: !!session, passkeys: keys[0].n };
  }

  async session(token?: string) {
    if (!token) return;
    const [row] = await this.db.query<{ token_hash: string }>(
      `UPDATE sessions SET seen_at = now() WHERE token_hash = $1 AND expires_at > now() AND seen_at > now() - make_interval(hours => $2) RETURNING token_hash`,
      [sha(token), IDLE_HOURS],
    );
    return row;
  }

  async setUp(code: string, passcode: string, caller: Caller) {
    const attempt = await this.attempt('setup', caller);
    if (!this.setupCode || !same(code.toUpperCase().replace(/[^A-Z0-9]/g, ''), this.setupCode.replace(/-/g, ''))) throw new UnauthorizedException('That setup code is not right.');
    const hash = await hashOf(passcode);
    const made = await this.db.query('INSERT INTO owner (passcode_hash) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id', [hash]);
    if (!made.length) throw new ConflictException('This admin already has an owner.');
    this.setupCode = undefined;
    return this.open(attempt, caller);
  }

  async signIn(passcode: string, caller: Caller) {
    const attempt = await this.attempt('passcode', caller);
    const owner = await this.owner();
    if (!owner || !(await matches(passcode, owner.passcode_hash))) {
      this.alerts.wrong('admin');
      throw new UnauthorizedException('That is not the passcode.');
    }
    return this.open(attempt, caller);
  }

  /** Signed in already, and asked once more before something that can't be undone. */
  async confirm(passcode: string, caller: Caller) {
    const attempt = await this.attempt('passcode', caller);
    const owner = await this.owner();
    if (!owner || !(await matches(passcode, owner.passcode_hash))) {
      this.alerts.wrong('admin');
      throw new UnauthorizedException('That is not the passcode you sign in with.');
    }
    await this.wasRight(attempt);
  }
  async wasRight(attempt: number) {
    await this.db.query('UPDATE sign_ins SET ok = true WHERE id = $1', [attempt]);
  }

  async signOut(token?: string) {
    if (token) await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
  }

  async changePasscode(token: string, old: string, next: string, caller: Caller) {
    const attempt = await this.attempt('passcode', caller);
    const owner = await this.owner();
    if (!owner || !(await matches(old, owner.passcode_hash))) {
      this.alerts.wrong('admin');
      throw new UnauthorizedException('The old passcode is not right.');
    }
    await this.db.query('UPDATE sign_ins SET ok = true WHERE id = $1', [attempt]);
    await this.db.query('UPDATE owner SET passcode_hash = $1', [await hashOf(next)]);
    await this.signOutOthers(token);
  }

  async signOutOthers(token: string) {
    await this.db.query('DELETE FROM sessions WHERE token_hash <> $1', [sha(token)]);
  }

  /** Who has been here: open sessions, passkeys and the last tries to sign in. */
  async security(token: string) {
    const [sessions, passkeys, signIns, alerts] = await Promise.all([
      this.db.query<{ token_hash: string }>('SELECT token_hash, device, place, created_at AS since, seen_at AS seen FROM sessions WHERE expires_at > now() AND seen_at > now() - make_interval(hours => $1) ORDER BY seen_at DESC', [IDLE_HOURS]),
      this.db.query('SELECT id, device, created_at AS since, used_at AS used FROM passkeys ORDER BY created_at'),
      this.db.query('SELECT id::int, ok, way, device, place, at FROM sign_ins ORDER BY id DESC LIMIT 12'),
      this.alerts.state(),
    ]);
    return { sessions: sessions.map(({ token_hash, ...rest }) => ({ ...rest, here: token_hash === sha(token) })), passkeys, signIns, ...alerts };
  }

  // Passkeys: Face ID, a fingerprint or the computer's own passcode.

  async signInOptions(which = 'SELECT id, transports FROM passkeys') {
    const keys = await this.db.query<{ id: string; transports: AuthenticatorTransport[] }>(which);
    const options = await generateAuthenticationOptions({ rpID: this.config.siteUrl.hostname, userVerification: 'required', allowCredentials: keys });
    this.remember(options.challenge);
    return options;
  }

  async signInWithKey(response: AuthenticationResponseJSON, caller: Caller) {
    const attempt = await this.attempt('passkey', caller);
    await this.checkKey(response);
    return this.open(attempt, caller);
  }
  /** The name of the passkey, when its answer is right. */
  async checkKey(response: AuthenticationResponseJSON) {
    const [key] = await this.db.query<{ id: string; public_key: string; counter: string; transports: AuthenticatorTransport[] }>('SELECT id, public_key, counter, transports FROM passkeys WHERE id = $1', [String(response?.id)]);
    if (!key) throw new UnauthorizedException('This device is not set up for the admin yet. Use your passcode.');
    const checked = await verifyAuthenticationResponse({
      response,
      expectedChallenge: (challenge) => this.isOurs(challenge),
      expectedOrigin: this.config.siteUrl.origin,
      expectedRPID: this.config.siteUrl.hostname,
      requireUserVerification: true,
      credential: { id: key.id, publicKey: new Uint8Array(Buffer.from(key.public_key, 'base64')), counter: Number(key.counter), transports: key.transports },
    }).catch(() => undefined);
    if (!checked?.verified) throw new UnauthorizedException('That did not work. Try again, or use your passcode.');
    await this.db.query('UPDATE passkeys SET counter = $2, used_at = now() WHERE id = $1', [key.id, checked.authenticationInfo.newCounter]);
    return key.id;
  }

  async newKeyOptions() {
    const keys = await this.db.query<{ id: string; transports: AuthenticatorTransport[] }>('SELECT id, transports FROM passkeys');
    const options = await generateRegistrationOptions({
      rpName: 'Portfolio admin', rpID: this.config.siteUrl.hostname, userName: 'Owner', userID: new TextEncoder().encode('owner'), attestationType: 'none', excludeCredentials: keys,
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
    });
    this.remember(options.challenge);
    // So that it can also open the vault.
    return { ...options, extensions: { ...options.extensions, prf: {} } };
  }

  async addKey(response: RegistrationResponseJSON, { agent }: Caller) {
    const checked = await verifyRegistrationResponse({
      response, expectedChallenge: (challenge) => this.isOurs(challenge), expectedOrigin: this.config.siteUrl.origin, expectedRPID: this.config.siteUrl.hostname, requireUserVerification: true,
    }).catch(() => undefined);
    if (!checked?.verified) throw new BadRequestException('That did not work. Please try again.');
    const { credential } = checked.registrationInfo;
    await this.db.query('INSERT INTO passkeys (id, public_key, counter, transports, device) VALUES ($1, $2, $3, $4, $5)', [
      credential.id, Buffer.from(credential.publicKey).toString('base64'), credential.counter, credential.transports ?? [], deviceOf(agent).device,
    ]);
  }

  async removeKey(id: string) {
    await this.db.query('DELETE FROM passkeys WHERE id = $1', [id]);
  }

  private remember(challenge: string) {
    const now = Date.now();
    for (const [old, until] of this.challenges) if (until < now || this.challenges.size > 500) this.challenges.delete(old);
    this.challenges.set(challenge, now + CHALLENGE_MS);
  }
  /** Each can be answered once. */
  private isOurs(challenge: string) {
    const until = this.challenges.get(challenge);
    this.challenges.delete(challenge);
    return !!until && until > Date.now();
  }

  /** Written down before the passcode is looked at, so that many tries at the same moment all count. */
  async attempt(way: Way, { address, agent }: Caller): Promise<number> {
    const { browser, device } = deviceOf(agent);
    const who = sha(`sign-in ${address}`);
    const [{ id }] = await this.db.query<{ id: number }>('INSERT INTO sign_ins (who, way, device, place) VALUES ($1, $2, $3, $4) RETURNING id::int', [who, way, `${browser} on ${device}`, placeName(await this.geo.find(address))]);
    const [{ mine, all }] = await this.db.query<{ mine: number; all: number }>(
      `SELECT count(*) FILTER (WHERE who = $1)::int AS mine, count(*)::int AS all FROM sign_ins
       WHERE NOT ok AND id < $2 AND at > now() - interval '15 minutes' AND (way LIKE 'vault%') = $3
         AND id > coalesce((SELECT max(id) FROM sign_ins WHERE ok AND who = $1 AND (way LIKE 'vault%') = $3), 0)`,
      [who, id, way.startsWith('vault')],
    );
    // A passkey can't be guessed, so strangers trying passcodes never lock the owner out of it.
    if (mine >= TRIES || (!['passkey', 'vault-key'].includes(way) && all >= TRIES_TOGETHER)) throw new HttpException('Too many wrong tries. Wait 15 minutes, or use Face ID.', 429);
    return id;
  }

  private async open(attempt: number, { address, agent }: Caller) {
    const token = randomBytes(32).toString('base64url');
    const { browser, device } = deviceOf(agent);
    await this.db.query('UPDATE sign_ins SET ok = true WHERE id = $1', [attempt]);
    await this.db.query('INSERT INTO sessions (token_hash, device, place, expires_at) VALUES ($1, $2, $3, now() + make_interval(days => $4))', [sha(token), `${browser} on ${device}`, placeName(await this.geo.find(address)), SESSION_DAYS]);
    return { token, seconds: SESSION_DAYS * 86_400 };
  }
}
