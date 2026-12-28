import { startAuthentication, type AuthenticationResponseJSON, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { ask } from './admin';

/**
 * All of the vault's encryption. It happens here, in the browser: the server gets sealed boxes and never a key.
 * One random key seals every password. That key is sealed itself, once with the passcode and once for each Face ID.
 */
export interface Login { id: string; name: string; user: string; password: string; address: string; note: string; changed?: string }
export interface VaultState { ready: boolean; salt?: string; rounds?: number; faceSalt?: string; faces: number; passkeys: number }
interface Box { id: string; sealed: string; changed: string }
interface Opened { wrapped: string; items: Box[] }
export interface Open { key: CryptoKey; logins: Login[]; broken: number }
type Bytes = Uint8Array<ArrayBuffer>;

const ROUNDS = 600_000;
const AT_ONCE = 25;
const AES = { name: 'AES-GCM', length: 256 } as const;
const words = new TextEncoder();
const toText = (bytes: Bytes) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
const toBytes = (text: string): Bytes => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
const random = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length));

/** `what` is sealed in as well, so that nobody can swap one box for another. */
async function seal(key: CryptoKey, bytes: Bytes, what: string) {
  const iv = random(12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: words.encode(what) }, key, bytes));
  const all = new Uint8Array(12 + box.length);
  all.set(iv);
  all.set(box, 12);
  return toText(all);
}
async function unseal(key: CryptoKey, sealed: string, what: string): Promise<Bytes> {
  const all = toBytes(sealed);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: words.encode(what) }, key, all.slice(12)));
}
const keyOf = (bytes: Bytes, extractable = false) => crypto.subtle.importKey('raw', bytes, AES, extractable, ['encrypt', 'decrypt']);

/** Two halves of the passcode: one opens the vault and stays here, the other shows the server that the passcode was right. */
async function halves(passcode: string, salt: string, rounds: number) {
  const secret = await crypto.subtle.importKey('raw', words.encode(passcode.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: toBytes(salt), iterations: rounds }, secret, 512));
  return { opener: await keyOf(bits.slice(0, 32)), proof: toText(bits.slice(32)) };
}
async function lockWith(passcode: string, key: CryptoKey) {
  const salt = toText(random(16));
  const { opener, proof } = await halves(passcode, salt, ROUNDS);
  return { salt, rounds: ROUNDS, proof, wrapped: await seal(opener, new Uint8Array(await crypto.subtle.exportKey('raw', key)), 'passcode') };
}

export async function createVault(passcode: string): Promise<Open> {
  const key = await crypto.subtle.generateKey(AES, true, ['encrypt', 'decrypt']);
  await ask('vault', 'POST', await lockWith(passcode, key));
  return { key, logins: [], broken: 0 };
}

async function unpack({ wrapped, items }: Opened, opener: CryptoKey, what: string): Promise<Open> {
  const key = await keyOf(await unseal(opener, wrapped, what), true);
  const logins = await Promise.all(items.map(async ({ id, sealed, changed }) => {
    try {
      return { ...(JSON.parse(new TextDecoder().decode(await unseal(key, sealed, `item ${id}`))) as Omit<Login, 'id'>), id, changed };
    } catch {
      return undefined;
    }
  }));
  const good = logins.filter((login) => login !== undefined);
  return { key, logins: good, broken: logins.length - good.length };
}
export async function openWithPasscode(passcode: string, { salt, rounds }: VaultState) {
  const { opener, proof } = await halves(passcode, salt!, rounds!);
  return unpack(await ask<Opened>('vault/open', 'POST', { proof }), opener, 'passcode');
}
export async function changePasscode(passcode: string, key: CryptoKey) {
  return ask<VaultState>('vault/passcode', 'PUT', await lockWith(passcode, key));
}

/** Face ID, a fingerprint or the computer's own lock turns a salt into a secret that only this passkey can make. */
async function face(path: string, faceSalt: string) {
  const options = await ask<PublicKeyCredentialRequestOptionsJSON>(path, 'POST');
  const extensions = { ...options.extensions, prf: { eval: { first: toBytes(faceSalt) } } } as PublicKeyCredentialRequestOptionsJSON['extensions'];
  const answer = await startAuthentication({ optionsJSON: { ...options, extensions } });
  const secret = (answer.clientExtensionResults as { prf?: { results?: { first?: ArrayBuffer } } }).prf?.results?.first;
  // The secret opens the vault, so it is taken out before the answer goes to the server.
  const response: AuthenticationResponseJSON = { ...answer, clientExtensionResults: {} };
  return { response, opener: secret && (await keyOf(new Uint8Array(await crypto.subtle.digest('SHA-256', secret)))) };
}
export async function openWithFace({ faceSalt }: VaultState) {
  const { response, opener } = await face('vault/face/options', faceSalt!);
  if (!opener) throw new Error('This browser can’t open the vault with Face ID. Use the passcode.');
  return unpack(await ask<Opened>('vault/face', 'POST', { response }), opener, 'face');
}
export async function addFace({ faceSalt }: VaultState, key: CryptoKey) {
  const { response, opener } = await face('vault/faces/options', faceSalt!);
  if (!opener) throw new Error('This device can’t do that yet. Remove it on the Security page, add it again there, and then try once more.');
  return ask<VaultState>('vault/faces', 'POST', { response, wrapped: await seal(opener, new Uint8Array(await crypto.subtle.exportKey('raw', key)), 'face') });
}

export async function saveLogins(key: CryptoKey, logins: Login[]) {
  const items = await Promise.all(logins.map(async ({ id, name, user, password, address, note }) => ({ id, sealed: await seal(key, words.encode(JSON.stringify({ name, user, password, address, note })), `item ${id}`) })));
  for (let i = 0; i < items.length; i += AT_ONCE) await ask('vault/items', 'PUT', { items: items.slice(i, i + AT_ONCE) });
}
export const removeLogin = (id: string) => ask(`vault/items/${id}`, 'DELETE');

/** Every kind of letter at least once, and none that look like another. */
export function strongPassword(length = 20) {
  const kinds = ['abcdefghijkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!#$%&*+-=?@_'];
  const pick = (letters: string) => {
    // Numbers over the last whole round would make some letters come up more often.
    const most = Math.floor(256 / letters.length) * letters.length;
    let n: number;
    do n = random(1)[0]!; while (n >= most);
    return letters[n % letters.length]!;
  };
  for (;;) {
    const made = Array.from({ length }, () => pick(kinds.join(''))).join('');
    if (kinds.every((letters) => [...letters].some((letter) => made.includes(letter)))) return made;
  }
}

/** What Chrome, Safari, Edge, Firefox and Bitwarden write into the file with somebody's passwords. */
const COLUMNS = { name: ['name', 'title'], user: ['username', 'login_username'], password: ['password', 'login_password'], address: ['url', 'login_uri', 'website'], note: ['note', 'notes'] };
export function readCsv(text: string): Omit<Login, 'id'>[] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  const file = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < file.length; i++) {
    const letter = file[i]!;
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (file[i + 1] === '"') cell += file[i++];
      else quoted = false;
    } else if (letter === '"') quoted = true;
    else if (letter === ',' || letter === '\n') {
      rows.at(-1)!.push(cell.replace(/\r$/, ''));
      cell = '';
      if (letter === '\n') rows.push([]);
    } else cell += letter;
  }
  rows.at(-1)!.push(cell.replace(/\r$/, ''));
  const heads = rows.shift()!.map((head) => head.trim().toLowerCase());
  const place = Object.entries(COLUMNS).map(([field, names]) => [field, heads.findIndex((head) => names.includes(head))] as const);
  if ((place.find(([field]) => field === 'password')?.[1] ?? -1) < 0) throw new Error('There is no column with passwords in that file.');
  return rows.map((row) => Object.fromEntries(place.map(([field, at]) => [field, (row[at] ?? '').slice(0, 2000)])) as unknown as Omit<Login, 'id'>)
    .filter(({ password }) => password).map((login) => ({ ...login, name: login.name || hostOf(login.address) || 'Without a name' }));
}
export const hostOf = (address: string) => {
  const whole = /^[a-z][a-z0-9+.-]*:/i.test(address) ? address : `https://${address}`;
  return address && URL.canParse(whole) ? new URL(whole).hostname.replace(/^www\./, '') : '';
};
