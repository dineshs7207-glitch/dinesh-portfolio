import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { AdminService, type Caller } from '../admin/admin.service';
import { AlertService } from '../admin/alert.service';
import { DatabaseService } from '../infra/database.service';
import type { ItemDto, LockDto } from './vault.dto';

/** So long after the last use it has to be opened again. */
const OPEN_MS = 10 * 60_000;
const MOST = 2000;
const sha = (text: string) => createHash('sha256').update(text).digest();

/**
 * Keeps what it cannot read. The browser turns the passcode into two halves: one opens the passwords and never leaves the
 * device, the other (`proof`) only shows that the passcode was right, so that wrong tries can be counted here.
 */
@Injectable()
export class VaultService {
  /** Sessions with an open vault, until when. */
  private readonly open = new Map<string, number>();

  constructor(
    private readonly db: DatabaseService,
    private readonly admin: AdminService,
    private readonly alerts: AlertService,
  ) {}

  private async vault() {
    return (await this.db.query<{ salt: string; rounds: number; proof_hash: string; wrapped: string; face_salt: string }>('SELECT salt, rounds, proof_hash, wrapped, face_salt FROM vault'))[0];
  }
  async state() {
    const [vault, [keys]] = await Promise.all([this.vault(), this.db.query<{ faces: number; passkeys: number }>('SELECT (SELECT count(*) FROM vault_keys)::int AS faces, (SELECT count(*) FROM passkeys)::int AS passkeys')]);
    return { ready: !!vault, salt: vault?.salt, rounds: vault?.rounds, faceSalt: vault?.face_salt, ...keys };
  }

  async create({ salt, rounds, proof, wrapped }: LockDto, session: string) {
    const made = await this.db.query('INSERT INTO vault (salt, rounds, proof_hash, wrapped, face_salt) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id', [salt, rounds, sha(proof).toString('hex'), wrapped, randomBytes(32).toString('base64')]);
    if (!made.length) throw new ConflictException('There already is a vault.');
    this.keepOpen(session);
  }

  private keepOpen(session: string) {
    const now = Date.now();
    for (const [old, until] of this.open) if (until < now) this.open.delete(old);
    this.open.set(sha(session).toString('hex'), now + OPEN_MS);
  }
  close(session: string) {
    this.open.delete(sha(session).toString('hex'));
  }
  private needsOpen(session: string) {
    if ((this.open.get(sha(session).toString('hex')) ?? 0) < Date.now()) throw new ForbiddenException('The vault is locked. Open it again.');
    this.keepOpen(session);
  }
  private items() {
    return this.db.query('SELECT id, sealed, changed_at AS changed FROM vault_items ORDER BY changed_at DESC');
  }

  async withPasscode(proof: string, session: string, caller: Caller) {
    const attempt = await this.admin.attempt('vault', caller);
    const vault = await this.vault();
    if (!vault || !timingSafeEqual(sha(proof), Buffer.from(vault.proof_hash, 'hex'))) {
      this.alerts.wrong('vault');
      throw new UnauthorizedException('That is not the passcode of your vault.');
    }
    await this.admin.wasRight(attempt);
    this.keepOpen(session);
    return { wrapped: vault.wrapped, items: await this.items() };
  }

  /** `known`: only the devices that can open it already. */
  faceOptions(known: boolean) {
    return this.admin.signInOptions(known ? 'SELECT p.id, p.transports FROM passkeys p JOIN vault_keys k ON k.passkey_id = p.id' : undefined);
  }
  async withFace(response: AuthenticationResponseJSON, session: string, caller: Caller) {
    const attempt = await this.admin.attempt('vault-key', caller);
    const id = await this.admin.checkKey(response);
    const [key] = await this.db.query<{ wrapped: string }>('SELECT wrapped FROM vault_keys WHERE passkey_id = $1', [id]);
    if (!key) throw new BadRequestException('This device can’t open the vault yet. Use the passcode.');
    await this.admin.wasRight(attempt);
    this.keepOpen(session);
    return { wrapped: key.wrapped, items: await this.items() };
  }
  async addFace(response: AuthenticationResponseJSON, wrapped: string, session: string) {
    this.needsOpen(session);
    const id = await this.admin.checkKey(response);
    await this.db.query('INSERT INTO vault_keys (passkey_id, wrapped) VALUES ($1, $2) ON CONFLICT (passkey_id) DO UPDATE SET wrapped = $2', [id, wrapped]);
  }

  async changePasscode({ salt, rounds, proof, wrapped }: LockDto, session: string) {
    this.needsOpen(session);
    await this.db.query('UPDATE vault SET salt = $1, rounds = $2, proof_hash = $3, wrapped = $4', [salt, rounds, sha(proof).toString('hex'), wrapped]);
  }

  async save(items: ItemDto[], session: string) {
    this.needsOpen(session);
    const [{ total }] = await this.db.query<{ total: number }>('SELECT count(*)::int AS total FROM vault_items');
    if (total + items.length > MOST) throw new BadRequestException(`The vault holds up to ${MOST} passwords.`);
    await this.db.query('INSERT INTO vault_items (id, sealed) SELECT * FROM unnest($1::uuid[], $2::text[]) ON CONFLICT (id) DO UPDATE SET sealed = excluded.sealed, changed_at = now()', [items.map(({ id }) => id), items.map(({ sealed }) => sealed)]);
  }
  async remove(id: string, session: string) {
    this.needsOpen(session);
    await this.db.query('DELETE FROM vault_items WHERE id::text = $1', [id]);
  }

  /** For a forgotten passcode. Nobody can open the old one, so all that is left is an empty one. */
  async startOver(passcode: string, caller: Caller) {
    await this.admin.confirm(passcode, caller);
    this.open.clear();
    await this.db.query('WITH a AS (DELETE FROM vault_items), b AS (DELETE FROM vault_keys) DELETE FROM vault');
  }
}
