import { BadRequestException, ConflictException, HttpException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { person } from '@portfolio/profile';
import { randomBytes } from 'node:crypto';
import { AppConfig } from '../config';
import { DatabaseService } from '../infra/database.service';
import { RedisService } from '../infra/redis.service';
import type { BookDto, BookingDto } from './booking.dto';
import { scriptFor } from './script';
import { DAYS_AHEAD, freeTimes, type Busy, type Hours } from './slots';

interface Row extends Hours { key: string; script: string | null }
interface Answer { busy?: [string, string][]; booked?: boolean; taken?: boolean; meet?: string; error?: string }

const KEPT = 60_000;
const DAY = 86_400;
const HOURS = 'days, opens, closes, minutes, zone';

/** Meetings booked on the site itself. Google does the calendar, the invitation and the video link, through a script in the owner's own account. */
@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);
  private seen?: { at: number; busy: Promise<Busy> };

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly config: AppConfig,
  ) {}

  private async row() {
    const read = async () => (await this.db.query<Row>(`SELECT key, script, ${HOURS} FROM booking`))[0];
    const row = await read();
    if (row) return row;
    await this.db.query('INSERT INTO booking (key) VALUES ($1) ON CONFLICT (id) DO NOTHING', [randomBytes(24).toString('base64url')]);
    return read();
  }

  /** For the owner. The code has the key in it, so it goes nowhere else. */
  async settings() {
    const { key, script, ...hours } = await this.row();
    return { connected: !!script, ...hours, code: scriptFor(key, this.config.siteUrl.host, person.name) };
  }

  async save({ script, ...hours }: BookingDto) {
    if (hours.closes - hours.opens < hours.minutes) throw new BadRequestException('The day has to end after it starts, with room for a meeting.');
    const row = await this.row();
    const address = script?.trim();
    if (address) {
      if (!address.startsWith(this.config.bookingScripts) || !/\/exec$/.test(address)) throw new BadRequestException('That is not the address of a web app. It starts with https://script.google.com and ends with /exec.');
      // Kept only when it answers, so that a wrong step shows now and not when somebody wants to meet.
      try {
        await this.busy({ ...row, script: address });
      } catch (error) {
        throw new BadRequestException(this.why((error as Error).message));
      }
    }
    await this.db.query('UPDATE booking SET script = coalesce($1, script), days = $2, opens = $3, closes = $4, minutes = $5, zone = $6', [address || null, hours.days, hours.opens, hours.closes, hours.minutes, hours.zone]);
    this.seen = undefined;
    return this.settings();
  }

  /** The next script gets a new key, so the old one is of no use to anybody. */
  async disconnect() {
    await this.db.query('UPDATE booking SET script = NULL, key = $1', [randomBytes(24).toString('base64url')]);
    this.seen = undefined;
    return this.settings();
  }

  private why(message: string) {
    if (message === 'key') return 'That is an older copy of the script. Copy it again from here, and make a new deployment.';
    if (/Calendar is not defined/.test(message)) return 'The script can\'t reach your calendar yet. Next to Services, add the Google Calendar API, then make a new deployment.';
    if (/not a script answer/.test(message)) return 'Google asked for a sign-in instead of answering. Under "Who has access", choose Anyone, and make a new deployment.';
    return 'The script did not answer. Check the steps, and try again in a minute.';
  }

  private async send({ script, key }: Row, what: object): Promise<Answer> {
    // Google answers with a redirect to a page that can be read once, which fetch follows.
    const response = await fetch(script!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, ...what }), signal: AbortSignal.timeout(25_000) });
    const text = await response.text();
    let answer: Answer;
    try {
      answer = JSON.parse(text) as Answer;
    } catch {
      throw new Error(`not a script answer (${response.status})`);
    }
    if (answer.error) throw new Error(answer.error);
    return answer;
  }

  private async busy(row: Row): Promise<Busy> {
    const now = Date.now();
    const { busy } = await this.send(row, { what: 'busy', from: new Date(now).toISOString(), to: new Date(now + (DAYS_AHEAD + 2) * DAY * 1000).toISOString() });
    if (!Array.isArray(busy)) throw new Error('no busy times');
    return busy.map(([from, to]) => [Date.parse(from), Date.parse(to)]);
  }

  /** The script takes a second or two, so what it said is good for a minute. It looks again before it books. */
  private async free(row: Row) {
    if (!this.seen || Date.now() - this.seen.at > KEPT) this.seen = { at: Date.now(), busy: this.busy(row) };
    const mine = this.seen;
    try {
      return freeTimes(row, await mine.busy);
    } catch (error) {
      if (this.seen === mine) this.seen = undefined;
      this.logger.warn(`The booking script failed: ${(error as Error).message}`);
      throw new ServiceUnavailableException('The calendar is not answering.');
    }
  }

  async times() {
    const row = await this.row();
    if (!row.script) return { connected: false };
    return { connected: true, minutes: row.minutes, times: (await this.free(row)).map((time) => new Date(time).toISOString()) };
  }

  async book({ id, start, name, email, note = '' }: BookDto, visitor: string) {
    const row = await this.row();
    if (!row.script) throw new ServiceUnavailableException('Booking is not open right now.');
    // Every booking sends an email to an address that a stranger typed.
    await this.limit(`booking:${visitor}`, 6, 3600);
    await this.limit(`booking:to:${email.toLowerCase()}`, 6, DAY);
    await this.limit('booking:all', 60, DAY);
    const from = Date.parse(start);
    let answer: Answer;
    if (!freeTimes(row, []).includes(from)) throw new ConflictException('That time is not free any more. Please pick another one.');
    try {
      answer = await this.send(row, { what: 'book', id: id.replace(/-/g, '').toLowerCase(), start: new Date(from).toISOString(), end: new Date(from + row.minutes * 60_000).toISOString(), name: name.trim(), email, note: note.trim() });
    } catch (error) {
      this.logger.error(`A booking failed: ${(error as Error).message}`);
      throw new ServiceUnavailableException('The calendar did not answer. Please try again.');
    } finally {
      this.seen = undefined;
    }
    if (answer.taken) throw new ConflictException('Somebody just took that time. Please pick another one.');
    if (!answer.booked) throw new ServiceUnavailableException('The calendar did not answer. Please try again.');
    return { start: new Date(from).toISOString(), minutes: row.minutes, meet: /^https:\/\/meet\.google\.com\//.test(answer.meet ?? '') ? answer.meet : undefined };
  }

  private async limit(key: string, most: number, seconds: number) {
    // Without the counter nobody can book, because without it nobody can be stopped either.
    if ((await this.redis.increment(key, seconds).catch(() => Infinity)) > most) throw new HttpException('That is a lot of bookings. Please try again later, or send an email.', 429);
  }
}
