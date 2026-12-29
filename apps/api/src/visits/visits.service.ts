import { HttpException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { isUUID } from 'class-validator';
import { AppConfig } from '../config';
import { DatabaseService } from '../infra/database.service';
import { deviceOf, isRobot } from '../infra/device';
import { GeoService, placeName } from '../infra/geo.service';
import { RedisService } from '../infra/redis.service';
import type { BeatDto, StartDto } from './visits.dto';

const DAY = 86_400;
/** The page says it is still open every 15 seconds, so a longer silence is not time spent. */
const BEAT_SECONDS = 20;
const HERE = "seen_at > now() - interval '45 seconds'";
const MOST_EVENTS = 200;

const sources: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'LinkedIn'], [/(^|\.)github\.(com|io)$/, 'GitHub'],
  [/^(t\.co|(www\.)?x\.com|(www\.)?twitter\.com)$/, 'X'], [/(^|\.)(facebook|instagram)\.com$/, 'Facebook or Instagram'], [/^mail\.|(^|\.)outlook\./, 'Email'], [/(^|\.)indeed\./, 'Indeed'], [/(^|\.)dice\.com$/, 'Dice'],
];

/** Who came, for how long and what they looked at. No address, no cookie and nothing kept on the visitor's device. */
@Injectable()
export class VisitsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(VisitsService.name);
  private cleanup?: NodeJS.Timeout;
  private key = { day: '', secret: '' };

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly geo: GeoService,
    private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap() {
    const run = () =>
      this.db.query('DELETE FROM visits WHERE started_at < now() - make_interval(days => $1)', [this.config.visitDays])
        .catch((error: Error) => this.logger.error(`Cleanup failed: ${error.message}`));
    void run();
    this.cleanup = setInterval(run, DAY * 1000);
    this.cleanup.unref();
  }
  onApplicationShutdown() {
    clearInterval(this.cleanup);
  }

  /** Tells visitors apart within one day. The key is random and forgotten after it, so nobody can be traced back. */
  private async visitorOf(address: string, agent: string) {
    const day = new Date().toISOString().slice(0, 10);
    if (this.key.day !== day) {
      const kept = await this.redis.get(`visitor-key:${day}`).catch(() => null);
      const secret = kept ?? randomBytes(32).toString('hex');
      if (!kept) await this.redis.set(`visitor-key:${day}`, secret, DAY).catch(() => undefined);
      this.key = { day, secret };
    }
    return createHash('sha256').update(`${this.key.secret} ${address} ${agent}`).digest('hex').slice(0, 24);
  }

  /** Against floods only. A whole office can share one address, and everybody in it counts. */
  private async limit(address: string, what: string, most: number) {
    if ((await this.redis.increment(`visits:${what}:${address}`, 600).catch(() => 0)) > most) throw new HttpException('Too many', 429);
  }

  async start({ from, to }: StartDto, address: string, agent: string): Promise<{ id?: string }> {
    if (isRobot(agent)) return {};
    await this.limit(address, 'start', 300);
    const visitor = await this.visitorOf(address, agent);
    const label = to?.normalize('NFKC').replace(/[^\p{L}\p{N} .&-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || null;
    // Reloading the page, or coming back within half an hour, is the same visit.
    const [open] = await this.db.query<{ id: string }>(
      `UPDATE visits SET seen_at = now(), label = coalesce($2, label)
       WHERE id = (SELECT id FROM visits WHERE visitor = $1 AND seen_at > now() - interval '30 minutes' ORDER BY seen_at DESC LIMIT 1) RETURNING id`,
      [visitor, label],
    );
    if (open) return open;
    const [{ browser, device }, spot] = [deviceOf(agent), await this.geo.find(address)];
    const [row] = await this.db.query<{ id: string }>(
      `INSERT INTO visits (visitor, source, label, device, browser, country, region, city, lat, lon) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [visitor, this.sourceOf(from), label, device, browser, spot.country ?? null, spot.region ?? null, spot.city ?? null, spot.lat ?? null, spot.lon ?? null],
    );
    return row;
  }

  private sourceOf(from?: string) {
    let host: string;
    try {
      host = new URL(from ?? '').hostname.toLowerCase();
    } catch {
      return 'Came directly';
    }
    if (host === this.config.siteUrl.hostname) return 'Came directly';
    return sources.find(([pattern]) => pattern.test(host))?.[1] ?? host.replace(/^www\./, '').slice(0, 60);
  }

  async beat({ id, kind, name }: BeatDto, address: string) {
    await this.limit(address, 'beat', 5000);
    const [visit] = await this.db.query<{ id: string }>(
      `UPDATE visits SET seconds = seconds + CASE WHEN now() - seen_at < make_interval(secs => $2) THEN round(extract(epoch FROM now() - seen_at))::int ELSE 0 END, seen_at = now()
       WHERE id = $1 AND seen_at > now() - interval '12 hours' RETURNING id`,
      [id, BEAT_SECONDS],
    );
    if (!visit || !kind || !name) return;
    await this.db.query(
      `INSERT INTO visit_events (visit_id, kind, name) SELECT $1, $2, $3
       WHERE (SELECT count(*) FROM visit_events WHERE visit_id = $1) < $4
         AND NOT EXISTS (SELECT 1 FROM visit_events WHERE visit_id = $1 AND kind = $2 AND name = $3 AND at > now() - interval '5 seconds')`,
      [id, kind, name, MOST_EVENTS],
    );
  }

  /** Days begin at midnight where the owner is. */
  async report(days: number, zone = 'UTC') {
    const since = [days - 1, zone];
    const today = "date_trunc('day', now() AT TIME ZONE $2::text)";
    const from = `started_at AT TIME ZONE $2::text >= ${today} - make_interval(days => $1::int)`;
    const [totals, before, perDay, projects, sources, reached, latest, places] = await Promise.all([
      this.db.query<object>(`SELECT count(*)::int AS visits, count(DISTINCT visitor)::int AS people, coalesce(round(avg(seconds)), 0)::int AS seconds,
        count(*) FILTER (WHERE started_at AT TIME ZONE $2::text >= ${today})::int AS today, count(*) FILTER (WHERE ${HERE})::int AS here FROM visits WHERE ${from}`, since),
      this.db.query<{ visits: number }>(`SELECT count(*)::int AS visits FROM visits WHERE started_at AT TIME ZONE $2::text >= ${today} - make_interval(days => $1::int * 2 + 1) AND NOT (${from})`, since),
      this.db.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day, (SELECT count(*)::int FROM visits WHERE started_at AT TIME ZONE $2::text >= day AND started_at AT TIME ZONE $2::text < day + interval '1 day') AS visits
        FROM generate_series(${today} - make_interval(days => $1::int), ${today}, interval '1 day') AS day ORDER BY 1`, since),
      this.db.query(`SELECT e.name, count(DISTINCT e.visit_id)::int AS visits FROM visit_events e JOIN visits v ON v.id = e.visit_id WHERE e.kind = 'project' AND v.${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 20`, since),
      this.db.query(`SELECT source AS name, count(*)::int AS visits FROM visits WHERE ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`, since),
      this.db.query(`SELECT e.kind AS name, count(DISTINCT e.visit_id)::int AS visits FROM visit_events e JOIN visits v ON v.id = e.visit_id WHERE e.kind IN ('call', 'chat', 'resume', 'email', 'booking', 'linkedin', 'x', 'github', 'youtube', 'instagram', 'video') AND v.${from} GROUP BY 1 ORDER BY 2 DESC, 1`, since),
      this.db.query<{ city?: string; region?: string; country?: string }>(`SELECT id, started_at AS at, seconds, source, label, device, browser, city, region, country, lat, lon, ${HERE} AS here,
        ARRAY(SELECT DISTINCT name FROM visit_events WHERE visit_id = visits.id AND kind = 'project') AS projects FROM visits WHERE ${from} ORDER BY seen_at DESC LIMIT 60`, since),
      this.db.query<{ city?: string; region?: string; country?: string }>(`SELECT city, region, country, min(lat) AS lat, min(lon) AS lon, count(*)::int AS visits, bool_or(${HERE}) AS here FROM visits WHERE ${from} AND lat IS NOT NULL GROUP BY 1, 2, 3 ORDER BY 6 DESC LIMIT 100`, since),
    ]);
    const named = <T extends { city?: string | null; region?: string | null; country?: string | null }>(rows: T[]) => rows.map(({ city, region, country, ...rest }) => ({ ...rest, place: placeName({ city: city ?? undefined, region: region ?? undefined, country: country ?? undefined }) }));
    return { days, ...totals[0], before: before[0].visits, perDay, projects, sources, reached, latest: named(latest), places: named(places) };
  }

  /** What one visitor did, step by step. */
  async story(id: string) {
    if (!isUUID(id)) throw new NotFoundException('No such visit');
    return this.db.query('SELECT kind, name, at FROM visit_events WHERE visit_id = $1 ORDER BY id', [id]);
  }
}
