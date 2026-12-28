import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { AppConfig } from '../config';
import { DatabaseService } from '../infra/database.service';

interface Mailer { address: string; secret: string; send_to: string; zone: string }
/** More than three wrong passcodes, and the owner hears about it at once. */
const TOO_MANY = 4;
/** Not one email per try: somebody trying for hours would fill the mailbox. */
const QUIET = 30 * 60_000;

@Injectable()
export class AlertService {
  private readonly logger = new Logger(AlertService.name);
  private readonly sent = new Map<string, number>();

  constructor(
    private readonly db: DatabaseService,
    private readonly config: AppConfig,
  ) {}

  private async mailer() {
    return (await this.db.query<Mailer>('SELECT address, secret, send_to, zone FROM mailer'))[0];
  }
  /** Never with the password in it. */
  async state() {
    const mailer = await this.mailer();
    return { mailer: mailer ? { address: mailer.address, to: mailer.send_to } : null };
  }

  /** Kept only when the test email went out, so that a typing mistake shows now and not on the day it matters. */
  async connect(address: string, secret: string, to: string, zone: string) {
    const mailer: Mailer = { address, secret: secret.replace(/\s/g, ''), send_to: to, zone };
    try {
      await this.send(mailer, 'Your alerts work', `This is a test from your admin at ${this.config.siteUrl.host}.\n\nIf somebody types a wrong passcode more than three times, you get an email like this one.`);
    } catch (error) {
      this.logger.warn(`The test email failed: ${(error as { code?: string }).code ?? 'unknown'}`);
      throw new BadRequestException((error as { code?: string }).code === 'EAUTH' ? 'Gmail did not accept that. Use an app password, not the normal one.' : 'The email could not be sent. Try again in a minute.');
    }
    await this.db.query('INSERT INTO mailer (address, secret, send_to, zone) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO UPDATE SET address = $1, secret = $2, send_to = $3, zone = $4', [mailer.address, mailer.secret, mailer.send_to, mailer.zone]);
  }
  async disconnect() {
    await this.db.query('DELETE FROM mailer');
  }

  private async send(mailer: Mailer, subject: string, text: string) {
    const [host, port] = this.config.mailServer.split(':');
    const secure = port === '465';
    const post = createTransport({ host, port: Number(port), secure, ignoreTLS: !secure, auth: { user: mailer.address, pass: mailer.secret }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
    await post.sendMail({ from: { name: 'Ziva', address: mailer.address }, to: mailer.send_to, subject, text });
  }

  /** After a wrong passcode. Nobody waits for the email, and a failure of it changes nothing for whoever is trying. */
  wrong(where: 'vault' | 'admin') {
    void this.warn(where).catch((error: Error) => this.logger.error(`The warning was not sent: ${error.message}`));
  }
  private async warn(where: 'vault' | 'admin') {
    const tries = await this.db.query<{ device: string; place: string; at: string }>(
      `SELECT device, place, at FROM sign_ins WHERE NOT ok AND (way LIKE 'vault%') = $1 AND at > now() - interval '24 hours'
         AND id > coalesce((SELECT max(id) FROM sign_ins WHERE ok AND (way LIKE 'vault%') = $1), 0) ORDER BY id DESC`, [where === 'vault']);
    if (tries.length < TOO_MANY || Date.now() - (this.sent.get(where) ?? 0) < QUIET) return;
    const mailer = await this.mailer();
    if (!mailer) return void this.logger.warn(`${tries.length} wrong passcodes, and no mailbox to warn the owner from`);
    this.sent.set(where, Date.now());
    const time = new Intl.DateTimeFormat('en-US', { timeZone: mailer.zone, dateStyle: 'medium', timeStyle: 'short' });
    const lines = tries.slice(0, 5).map(({ device, place, at }) => `- ${time.format(new Date(at))}: ${device}, ${place}`);
    try {
      await this.send(mailer, where === 'vault' ? 'Wrong passcode for your vault' : 'Wrong passcode for your admin',
        `Somebody typed a wrong passcode ${tries.length} times ${where === 'vault' ? 'to open your vault' : 'to sign in to your admin'}. It stayed closed.\n\n${lines.join('\n')}\n\nIf this was you, there is nothing to do. If not, sign in at ${this.config.siteUrl.origin}/adminlogin, open Security and sign out every other device.`);
    } catch (error) {
      this.sent.delete(where);
      throw error;
    }
  }
}
