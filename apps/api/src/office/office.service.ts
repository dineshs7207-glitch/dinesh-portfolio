import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { person, projects } from '@portfolio/profile';
import { AdminService } from '../admin/admin.service';
import { AnswerProvider, type ChatMessage } from '../ai/answer-provider';
import { AppConfig } from '../config';
import { ContentService } from '../content/content.service';
import { DatabaseService } from '../infra/database.service';
import { VisitsService } from '../visits/visits.service';
import { isCost, isStatus, manner, wishIn, type Action, type BotName, type BotState, type Wish } from './bots';

/** Old enough that nobody misses them. */
const OLD_VISITS = 90;
/** So many wrong tries in a day, and Uranus wants to lock everybody else out. */
const SUSPICIOUS = 3;
const SLOW = 1500;
const CHECKED = 5 * 60_000;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const owner = person.name.split(' ')[0];

interface Approval { id: string; bot: BotName; action: Action; what: string; why: string; basis: string | null; state: string; at: string; decided_at: string | null }

/** The office: what the little bots know, what they ask for, and what happens after a yes. */
@Injectable()
export class OfficeService {
  private readonly logger = new Logger(OfficeService.name);
  private checked?: { at: number; result: Promise<{ ok: boolean; ms: number }> };

  constructor(
    private readonly db: DatabaseService,
    private readonly visits: VisitsService,
    private readonly content: ContentService,
    private readonly admin: AdminService,
    private readonly answers: AnswerProvider,
    private readonly config: AppConfig,
  ) {}

  /** The time until the first page of the site is there, as asked from this server. */
  private speed() {
    if (!this.checked || Date.now() - this.checked.at > CHECKED) {
      const begun = performance.now();
      const result = fetch(this.config.siteUrl, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'office-check bot' } })
        .then(async (response) => ({ ok: response.ok && !!(await response.text()), ms: Math.round(performance.now() - begun) }))
        .catch(() => ({ ok: false, ms: 0 }));
      this.checked = { at: Date.now(), result };
    }
    return this.checked.result;
  }

  /** What each of them knows right now. */
  async bots(zone?: string): Promise<BotState[]> {
    const [seen, speed, versions, [talk], tries, [room], [notes]] = await Promise.all([
      this.visits.report(7, zone) as Promise<Awaited<ReturnType<VisitsService['report']>> & { here: number; today: number; visits: number }>,
      this.speed(),
      this.content.versions(),
      this.db.query<{ week: number; latest: string | null }>(
        `SELECT count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS week, (SELECT content FROM messages WHERE role = 'user' ORDER BY id DESC LIMIT 1) AS latest FROM messages WHERE role = 'user'`),
      this.wrongTries(),
      this.db.query<{ bytes: string }>('SELECT pg_database_size(current_database())::text AS bytes'),
      this.db.query<{ total: number }>('SELECT count(*)::int AS total FROM ziva_notes'),
    ]);
    const { here, today, visits } = seen;
    const place = (seen.latest[0] as { place?: string } | undefined)?.place;
    const top = projects.find(({ id }) => id === (seen.projects[0] as { name: string } | undefined)?.name)?.company;
    const from = seen.sources as { name: string; visits: number }[];
    const reached = (seen.reached as { name: string; visits: number }[]).filter(({ name }) => ['resume', 'email', 'booking', 'linkedin', 'github', 'x', 'youtube', 'instagram'].includes(name));
    const megabytes = Math.max(1, Math.round(Number(room.bytes) / 1_048_576));
    const latest = talk.latest?.replace(/\s+/g, ' ').trim();
    return [
      { name: 'mercury', job: 'Reading what visitors ask your bot', connected: true, mood: talk.week ? 'happy' : 'curious', short: talk.week ? `${count(talk.week, 'question')} this week.` : 'No questions this week.',
        fact: `${talk.week ? `Visitors asked your bot ${count(talk.week, 'question')} in the last seven days.` : 'Nobody asked your bot anything in the last seven days.'}${latest ? ` The latest was: “${latest.length > 90 ? `${latest.slice(0, 90)}…` : latest}”` : ''} Your email is not connected yet.` },
      { name: 'earth', job: 'Counting your visitors', connected: true, mood: here ? 'love' : 'curious', short: here ? `${count(here, 'person', 'people')} here right now!` : `${count(today, 'visit')} today.`,
        fact: `${here ? `${count(here, 'person is', 'people are')} on your site right now. ` : ''}${count(today, 'visit')} today, ${visits} in the last seven days.${place && !/unknown/i.test(place) ? ` The latest came from ${place}.` : ''}` },
      { name: 'mars', job: 'Watching how fast your site opens', connected: true, mood: !speed.ok || speed.ms > SLOW ? 'worried' : 'happy', short: speed.ok ? `The site answers in ${speed.ms} ms.` : 'The site did not answer me!',
        fact: speed.ok ? `Your site answered in ${speed.ms} milliseconds when I last asked. ${speed.ms > SLOW ? 'That is slow. I do not like it.' : 'That is quick. I am calm. Almost.'}` : 'Your site did not answer when I last asked. Please have a look.' },
      { name: 'jupiter', job: 'Looking after your portfolio', connected: true, mood: 'proud', short: versions.length ? `Last change: ${versions[0].note}` : 'No changes yet.',
        fact: versions.length ? `The latest change to your site: ${versions[0].note}. I keep the older versions, so I can take it back.` : 'You have not changed your site yet. I am ready when you are.' },
      { name: 'venus', job: 'Seeing what people like', connected: true, mood: 'love', short: top ? `${top} is the favorite.` : 'No favorite yet.',
        fact: [top ? `${top} is what people open most this week.` : 'Nobody opened a project this week.', from[0] && `Most visits: ${from[0].name}.`, reached.length && `They also opened: ${reached.map(({ name, visits: n }) => `${name} ${n}`).join(', ')}.`].filter(Boolean).join(' ') },
      { name: 'saturn', job: 'Waiting for your bills and invoices', connected: false, mood: 'happy', short: 'No bills to count yet.', fact: 'Nothing is connected to me yet, so I will not guess any numbers. The Money page comes later. I am polishing my ring.' },
      { name: 'uranus', job: 'Guarding the door', connected: true, mood: tries >= SUSPICIOUS ? 'worried' : 'curious', short: tries ? `${count(tries, 'wrong try', 'wrong tries')} at the door today.` : 'Nobody tried the door.',
        fact: tries ? `${count(tries, 'wrong try', 'wrong tries')} to get in during the last 24 hours.` : 'No wrong tries to get in during the last 24 hours. I checked the lock. Twice.' },
      { name: 'neptune', job: 'Keeping an eye on the storage, mostly closed', connected: true, mood: 'sleepy', short: `${megabytes} MB in the database.`, fact: `Everything you saved takes ${megabytes} MB in the database. The server program has been awake for ${this.awake()}. Longer than me.` },
      { name: 'pluto', job: 'Keeping the notes you gave Ziva', connected: true, mood: 'happy', short: `${count(notes.total, 'note')} in my box.`, fact: notes.total ? `I keep ${count(notes.total, 'note')} that you asked Ziva to remember.` : 'No notes yet. Tell Ziva: remember that, and then what it is. I keep it.' },
    ];
  }
  private awake() {
    const hours = Math.floor(process.uptime() / 3600);
    return hours >= 48 ? `${Math.floor(hours / 24)} days` : hours ? count(hours, 'hour') : count(Math.max(1, Math.floor(process.uptime() / 60)), 'minute');
  }
  private async wrongTries() {
    const [{ total }] = await this.db.query<{ total: number }>("SELECT count(*)::int AS total FROM sign_ins WHERE NOT ok AND at > now() - interval '24 hours'");
    return total;
  }

  async look(zone?: string) {
    const tries = await this.wrongTries();
    if (tries >= SUSPICIOUS) {
      const [lately] = await this.db.query("SELECT 1 FROM approvals WHERE action = 'sign-out-others' AND at > now() - interval '24 hours' LIMIT 1");
      if (!lately) await this.wish('uranus', { action: 'sign-out-others', what: 'Sign out every other device', why: `${tries} wrong tries to sign in within a day. You stay signed in here.` });
    }
    const [bots, rows] = await Promise.all([
      this.bots(zone),
      this.db.query<Approval>("SELECT * FROM (SELECT * FROM approvals ORDER BY (state = 'open') DESC, coalesce(decided_at, at) DESC LIMIT 20) shown ORDER BY coalesce(decided_at, at) DESC"),
    ]);
    const shown = rows.map(({ id, bot, what, why, state, at, decided_at }) => ({ id, bot, what, why, state, at: decided_at ?? at }));
    return { bots, needs: shown.filter(({ state }) => state === 'open'), decided: shown.filter(({ state }) => state !== 'open').slice(0, 6) };
  }

  private async wish(bot: BotName, { action, what, why, basis }: Wish) {
    await this.db.query("INSERT INTO approvals (bot, action, what, why, basis) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (action) WHERE state = 'open' DO UPDATE SET what = excluded.what, why = excluded.why, basis = excluded.basis, at = now()", [bot, action, what, why, basis ?? null]);
  }

  private async prepare(action: Action): Promise<Wish | undefined> {
    switch (action) {
      case 'clear-questions': {
        const [{ total }] = await this.db.query<{ total: number }>('SELECT count(*)::int AS total FROM interviews');
        return total ? { action, what: `Delete ${count(total, 'conversation')} visitors had with your bot`, why: 'You asked for it. They can’t be brought back.' } : undefined;
      }
      case 'clear-visits': {
        const [{ total }] = await this.db.query<{ total: number }>('SELECT count(*)::int AS total FROM visits WHERE started_at < now() - make_interval(days => $1)', [OLD_VISITS]);
        return total ? { action, what: `Delete ${count(total, 'visit')} older than ${OLD_VISITS} days`, why: 'You asked for it. They can’t be brought back.' } : undefined;
      }
      case 'undo-change': {
        const [latest] = await this.content.versions();
        return latest ? { action, what: `Take back the latest change: ${latest.note}`, why: 'You asked for it. The site changes at once.', basis: latest.id } : undefined;
      }
      case 'sign-out-others':
        return { action, what: 'Sign out every other device', why: 'You asked for it. You stay signed in here.' };
      case 'clear-notes': {
        const [{ total }] = await this.db.query<{ total: number }>('SELECT count(*)::int AS total FROM ziva_notes');
        return total ? { action, what: `Forget ${count(total, 'note')}`, why: 'You asked for it. They can’t be brought back.' } : undefined;
      }
    }
  }

  /** The owner talks to one of them. What the model says is only said, never done. */
  async ask(bot: BotName, text: string, zone?: string, before: ChatMessage[] = []): Promise<{ say: string; asked: boolean; worded?: boolean }> {
    const action = wishIn(bot, text);
    if (action) {
      const wish = await this.prepare(action);
      if (!wish) return { say: 'There is nothing there. I looked twice.', asked: false };
      await this.wish(bot, wish);
      return { say: `I can do that: ${wish.what.replace(/^./, (letter) => letter.toLowerCase())}. It needs your yes first. It is on the list.`, asked: true };
    }
    const state = (await this.bots(zone)).find(({ name }) => name === bot)!;
    if (isStatus(text)) return { say: state.fact, asked: false };
    if (isCost(text)) return { say: 'Nothing. I run on your own server, next to everything else.', asked: false };
    const name = bot.replace(/^./, (letter) => letter.toUpperCase());
    const instructions = `You are ${name}, a tiny round planet robot in the office of ${owner}'s website. You are ${manner[bot]}, cute and funny. You are talking to ${owner}, your boss. Ziva is the boss of all the bots. Your job: ${state.job.toLowerCase()}. What you know: ${state.fact.replace(/ The latest was: “.*?”/, '')} Answer in one or two short sentences, in the language of the message, without emoji or lists. You can only talk and report. Never claim that you did something or know something else.`;
    let said = '';
    try {
      if (this.answers.enabled) for await (const words of this.answers.write(instructions, [...before, { role: 'user', content: text }], AbortSignal.timeout(45_000), 70)) said += words;
    } catch (error) {
      this.logger.warn(`${name} lost the thread: ${(error as Error).message}`);
    }
    said = said.replace(/\[[^\]]*\]?|[*_#`~<>|]|\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();
    // Cut off in the middle of a sentence: up to the last whole one.
    const whole = /^.*[.!?।…]/su.exec(said)?.[0] ?? said;
    return { worded: !!whole, say: whole || `My little head is still warming up. But this I know: ${state.fact}`, asked: false };
  }

  async decide(id: string, yes: boolean, token: string) {
    // Taken once: a second tap, or a second window, finds nothing.
    const [wish] = /^\d{1,18}$/.test(id) ? await this.db.query<Approval>("UPDATE approvals SET state = $2, decided_at = now() WHERE id = $1 AND state = 'open' RETURNING *", [id, yes ? 'yes' : 'no']) : [];
    if (!wish) throw new NotFoundException('That one is already decided.');
    if (!yes) return;
    try {
      await this.carryOut(wish, token);
    } catch (error) {
      await this.db.query("UPDATE approvals SET state = 'failed' WHERE id = $1", [id]);
      throw error;
    }
  }

  private async carryOut({ action, basis }: Approval, token: string) {
    switch (action) {
      case 'clear-questions':
        return this.db.query('DELETE FROM interviews');
      case 'clear-visits':
        return this.db.query('DELETE FROM visits WHERE started_at < now() - make_interval(days => $1)', [OLD_VISITS]);
      case 'undo-change': {
        const [latest, before] = await this.content.versions();
        if (!latest || String(latest.id) !== basis) throw new ConflictException('The site was changed again since then. Ask Jupiter once more.');
        return this.content.restore(before?.id ?? 0, latest.id);
      }
      case 'sign-out-others':
        return this.admin.signOutOthers(token);
      case 'clear-notes':
        return this.db.query('DELETE FROM ziva_notes');
    }
  }
}
