import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { applyContent, checkSection, ContentError, sectionIds, sections, type Content, type Section } from '@portfolio/profile';
import { AnswerProvider } from '../ai/answer-provider';
import { DatabaseService } from '../infra/database.service';

const KEEP_VERSIONS = 200;

export interface Version {
  id: number;
  note: string;
  at: string;
}

/** The first bytes say what a file really is, whatever it is called. */
function imageType(bytes: Buffer): string | undefined {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
}

/** What the owner saved over the facts in the code. The site asks for it on every page view, the bot has it in memory. */
@Injectable()
export class ContentService implements OnModuleInit {
  private content: Content = {};
  private version = 0;
  private saving: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly db: DatabaseService,
    private readonly ai: AnswerProvider,
  ) {}

  async onModuleInit() {
    await this.db.ready;
    const [row] = await this.db.query<{ id: string; content: Content }>('SELECT id, content FROM content_versions ORDER BY id DESC LIMIT 1');
    if (row) this.use(Number(row.id), row.content);
  }

  current() {
    return { version: this.version, content: this.content };
  }

  /** What visitors may see: nothing that is hidden. */
  forVisitors(): Content {
    const shown = Object.entries(this.content).map(([section, value]) => [section, Array.isArray(value) ? value.filter((item: { hidden?: boolean }) => !item.hidden) : value]);
    return Object.fromEntries(shown) as Content;
  }

  async versions(): Promise<Version[]> {
    const rows = await this.db.query<{ id: string; note: string; at: string }>('SELECT id, note, created_at AS at FROM content_versions ORDER BY id DESC LIMIT 20');
    return rows.map((row) => ({ ...row, id: Number(row.id) }));
  }

  /** `basedOn` is the version the owner was looking at, so that two open windows can't silently undo each other. */
  saveSection(section: Section, value: unknown, basedOn: number) {
    return this.oneByOne(async () => {
      if (!sectionIds.includes(section)) throw new BadRequestException('There is no such section.');
      this.sameAs(basedOn);
      const content = { ...this.content };
      if (value === null) delete content[section];
      else {
        try {
          Object.assign(content, { [section]: checkSection(section, value, this.content) });
        } catch (error) {
          if (error instanceof ContentError) throw new BadRequestException(error.message);
          throw error;
        }
      }
      await this.store(content, value === null ? `${sections[section].label}: back to the original` : `${sections[section].label} changed`);
      return this.current();
    });
  }

  /** Goes back to how the site was in an earlier version, or before the first one (0). That is a new version too, so nothing is ever lost. */
  restore(id: number, basedOn: number) {
    return this.oneByOne(async () => {
      this.sameAs(basedOn);
      const [row] = id ? await this.db.query<{ content: Content; at: Date }>('SELECT content, created_at AS at FROM content_versions WHERE id = $1', [id]) : [{ content: {} }];
      if (!row) throw new BadRequestException('That version is no longer there.');
      await this.store(row.content, id ? `Back to version ${id}` : 'Back to the original site');
      return this.current();
    });
  }

  async addPicture(bytes: unknown) {
    const type = Buffer.isBuffer(bytes) ? imageType(bytes) : undefined;
    if (!type) throw new BadRequestException('That is not a picture I can use. Try a JPG, PNG or WebP.');
    const [{ id }] = await this.db.query<{ id: string }>('INSERT INTO media (type, bytes) VALUES ($1, $2) RETURNING id', [type, bytes]);
    return { src: `/media/${id}` };
  }

  async picture(id: string) {
    const [row] = await this.db.query<{ type: string; bytes: Uint8Array }>('SELECT type, bytes FROM media WHERE id = $1', [id]);
    return row && { type: row.type, bytes: Buffer.from(row.bytes) };
  }

  private sameAs(basedOn: number) {
    if (basedOn !== this.version) throw new BadRequestException('The site was changed in another window. Reload this page to see it, then make your change again.');
  }

  private async store(content: Content, note: string) {
    const [{ id }] = await this.db.query<{ id: string }>('INSERT INTO content_versions (content, note) VALUES ($1, $2) RETURNING id', [JSON.stringify(content), note]);
    await this.db.query('DELETE FROM content_versions WHERE id <= $1', [Number(id) - KEEP_VERSIONS]);
    this.use(Number(id), content);
    this.ai.factsChanged();
  }

  private use(version: number, content: Content) {
    applyContent(content);
    this.version = version;
    this.content = content;
  }

  private oneByOne<T>(work: () => Promise<T>): Promise<T> {
    const next = this.saving.then(work);
    this.saving = next.catch(() => undefined);
    return next;
  }
}
