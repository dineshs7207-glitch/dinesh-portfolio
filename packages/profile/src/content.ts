import { deriveAgain, refill } from './derive';
import { certifications, education, headlineNumbers, jobs, person, projects, skills, type Certificate, type Degree, type Job, type Project, type SkillArea } from './facts';
import { websites } from './websites';

/** What the owner can edit in the admin, section by section. A section that was never edited is not in it. */
export interface Content {
  intro?: Intro;
  projects?: Project[];
  websites?: Project[];
  jobs?: Job[];
  education?: Degree[];
  certifications?: Certificate[];
  skills?: SkillArea[];
}
export type Intro = typeof person & { numbers: [value: string, label: string][] };
export type Section = keyof Content;
export type FullContent = Required<Content>;
export type Item = Record<string, unknown> & { hidden?: boolean };

/** One thing to fill in. The form in the admin and the check on the server are both made from this. */
export interface Field {
  /** `try.url` is `url` inside `try`. */
  key: string;
  label: string;
  /** `line` is one line, `text` a paragraph, `lines` a list, `pairs` a list of two, `levels` a tool with a number, `shots` pictures with a caption. */
  kind: 'line' | 'text' | 'lines' | 'pairs' | 'levels' | 'link' | 'email' | 'image' | 'shots' | 'yes' | 'project';
  most: number;
  needed?: boolean;
  /** What the two halves of a pair are called. */
  halves?: [string, string];
  /** Only for what was added in the admin. What was there before has something better in that place. */
  added?: boolean;
}

export interface SectionSpec {
  label: string;
  /** What one of them is called. */
  one: string;
  /** The field that tells them apart, and the ones to show in a list. */
  id: string;
  title: string;
  under: string;
  fields: Field[];
}

const line = (key: string, label: string, most = 120, needed = true): Field => ({ key, label, kind: 'line', most, needed });
const text = (key: string, label: string, most = 600, needed = true): Field => ({ key, label, kind: 'text', most, needed });
const lines = (key: string, label: string, needed = false): Field => ({ key, label, kind: 'lines', most: 400, needed });
const pairs = (key: string, label: string, halves: [string, string]): Field => ({ key, label, kind: 'pairs', most: 120, halves });

/** A sample website is shown like a project, so it is filled in like one. */
const projectFields: Field[] = [
  line('company', 'Name or company'), line('title', 'Title'), text('summary', 'Short summary'),
  { key: 'own', label: 'Made on my own, not for an employer', kind: 'yes', most: 1 },
  { key: 'try.image', label: 'Main picture', kind: 'image', most: 200, needed: true, added: true },
  { key: 'try.url', label: 'Website address', kind: 'link', most: 300, added: true },
  { key: 'try.source', label: 'Code address', kind: 'link', most: 300, added: true },
  pairs('stats', 'Results', ['Number', 'What it means']), lines('about', 'About it', true), lines('did', 'What I did', true),
  pairs('flow', 'How it works', ['Step', 'Built with']), lines('stack', 'Tools'),
  { key: 'shots', label: 'Pictures', kind: 'shots', most: 120 },
];

export const sections: Record<Section, SectionSpec> = {
  projects: {
    label: 'Projects', one: 'project', id: 'id', title: 'company', under: 'title', fields: projectFields,
  },
  websites: {
    label: 'Websites', one: 'website', id: 'id', title: 'company', under: 'title',
    // It is always his own, and there is always a site to open.
    fields: projectFields.filter(({ key }) => key !== 'own').map((field) => (field.key === 'try.url' ? { ...field, needed: true } : field)),
  },
  jobs: {
    label: 'Experience', one: 'job', id: 'logo', title: 'company', under: 'role',
    fields: [
      line('company', 'Company'), line('role', 'My role'), line('dates', 'Dates', 60), text('about', 'What the company does', 300), lines('highlights', 'What I did there', true),
      pairs('metrics', 'Results', ['Number', 'What it means']), lines('stack', 'Tools'), { key: 'project', label: 'Project on this site', kind: 'project', most: 40 },
      text('detail', 'More for the visitor bot, not shown on the page', 2500, false),
    ],
  },
  education: { label: 'Education', one: 'degree', id: 'id', title: 'title', under: 'where', fields: [line('title', 'Degree'), line('where', 'School and place', 160), line('years', 'Years', 60)] },
  certifications: {
    label: 'Certificates', one: 'certificate', id: 'id', title: 'title', under: 'issuer',
    fields: [
      line('title', 'Certificate'), line('issuer', 'Given by'), { key: 'image', label: 'Badge', kind: 'image', most: 200, added: true }, lines('covers', 'What it covers'),
      { key: 'link', label: 'Link to it', kind: 'link', most: 300, needed: true },
    ],
  },
  skills: {
    label: 'Skills', one: 'skill area', id: 'id', title: 'name', under: 'short',
    fields: [
      line('name', 'Area', 60), text('short', 'In one line'), { key: 'tools', label: 'Tools, and how I rate myself out of 100', kind: 'levels', most: 60, needed: true },
      pairs('metrics', 'Results', ['Number', 'What it means']), lines('also', 'Also'),
    ],
  },
  intro: {
    label: 'Intro', one: 'intro', id: '', title: 'name', under: 'role',
    fields: [
      line('headline', 'Headline', 160), text('intro', 'Under the headline'), line('name', 'Name', 60), line('role', 'Role', 80), pairs('numbers', 'Big numbers', ['Number', 'What it means']),
      text('greeting', 'First message in the chat', 300), { key: 'email', label: 'Email', kind: 'email', most: 120, needed: true },
      { key: 'linkedin', label: 'LinkedIn', kind: 'link', most: 200, needed: true }, { key: 'x', label: 'X', kind: 'link', most: 200, needed: true }, { key: 'github', label: 'GitHub', kind: 'link', most: 200, needed: true },
      { key: 'youtube', label: 'YouTube', kind: 'link', most: 200, needed: true },
      { key: 'instagram', label: 'Instagram', kind: 'link', most: 200, needed: true },
      { key: 'booking', label: 'Booking link', kind: 'link', most: 300 },
    ],
  },
};
export const sectionIds = Object.keys(sections) as Section[];

const original: FullContent = structuredClone({ intro: { ...person, numbers: headlineNumbers }, projects, websites, jobs, education, certifications, skills });
export const originalOf = <S extends Section>(section: S): FullContent[S] => structuredClone(original[section]);
/** Everything there is to edit, also what is hidden. */
export const fullContent = (content: Content = {}): FullContent => structuredClone({ ...original, ...content, intro: { ...original.intro, ...content.intro } });

let applied = '{}';
/** Puts what the owner saved in place of the facts in the code. Everything made from them follows. */
export function applyContent(content: Content = {}) {
  const next = JSON.stringify(content);
  if (next === applied) return;
  applied = next;
  const { intro: { numbers, ...who }, ...lists } = fullContent(content);
  Object.assign(person, who);
  refill(headlineNumbers, numbers);
  const shown = <T extends { hidden?: boolean }>(items: T[]) => items.filter(({ hidden }) => !hidden);
  refill(projects, shown(lists.projects));
  refill(websites, shown(lists.websites));
  refill(jobs, shown(lists.jobs));
  refill(education, shown(lists.education));
  refill(certifications, shown(lists.certifications));
  refill(skills, shown(lists.skills));
  deriveAgain();
}

export const valueAt = (item: object, key: string): unknown => key.split('.').reduce<unknown>((value, part) => (value as Record<string, unknown> | undefined)?.[part], item);
/** The same item with one thing changed. */
export function withValue<T extends object>(item: T, key: string, value: unknown): T {
  const [first, ...rest] = key.split('.');
  return { ...item, [first]: rest.length ? withValue(((item as Record<string, unknown>)[first] ?? {}) as object, rest.join('.'), value) : value };
}
/** Whether it was in the code before anybody edited anything. */
export const isOriginal = (section: Section, id: unknown) => section === 'intro' || (original[section] as object[]).some((item) => valueAt(item, sections[section].id) === id);
export const fieldsFor = (section: Section, item: object) => sections[section].fields.filter(({ added }) => !added || !isOriginal(section, valueAt(item, sections[section].id)));

const PICTURE = /^\/(media\/[0-9a-f-]{36}|(shots|projects|badges)\/[\w.-]+)$/;
const link = (value: string) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/** A sentence for the owner when something can't be saved like this. */
export class ContentError extends Error {}

function clean({ key, label, kind, most, needed }: Field, value: unknown, projectIds: string[]): unknown {
  const fail = (why: string) => new ContentError(`${label}: ${why}`);
  const words = (from: unknown, limit = most) => {
    if (typeof from !== 'string') throw fail('this should be text.');
    const tidy = from.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim();
    if (tidy.length > limit) throw fail(`this is ${tidy.length - limit} letters too long.`);
    return tidy;
  };
  const list = (from: unknown, limit = 40) => {
    if (from === undefined) return [];
    if (!Array.isArray(from) || from.length > limit) throw fail(`up to ${limit} are possible.`);
    return from as unknown[];
  };
  const once = (keys: string[]) => {
    const twice = keys.find((item, i) => keys.indexOf(item) !== i);
    if (twice) throw fail(`"${twice}" is in it twice.`);
  };
  switch (kind) {
    case 'yes':
      return value === true || undefined;
    case 'lines': {
      const all = list(value).map((item) => words(item)).filter(Boolean);
      once(all);
      if (needed && !all.length) throw fail('write at least one.');
      return all;
    }
    case 'pairs': {
      const all = list(value, 12).map((pair) => list(pair, 2).map((half) => words(half))).filter((pair) => pair.some(Boolean));
      if (all.some((pair) => pair.length !== 2 || pair.includes(''))) throw fail('fill in both sides.');
      // `flow` is told apart by its first half on the page, the others by what they mean.
      once(all.map((pair) => pair[key === 'flow' ? 0 : 1]));
      return all;
    }
    case 'levels': {
      const all = list(value).map((pair) => list(pair, 2)).map(([name, level]) => [words(name), Math.round(Number(level))] as const).filter(([name]) => name);
      if (all.some(([, level]) => !(level >= 0 && level <= 100))) throw fail('the number goes from 0 to 100.');
      once(all.map(([name]) => name));
      if (needed && !all.length) throw fail('write at least one.');
      return all;
    }
    case 'shots': {
      const all = list(value, 12).map((shot) => {
        const { src, title, text: under, phone } = (shot ?? {}) as Record<string, unknown>;
        if (typeof src !== 'string' || !PICTURE.test(src)) throw fail('one of them is not a picture from this site.');
        return { src, title: words(title), text: words(under ?? ''), ...(phone === true && { phone }) };
      });
      if (all.some(({ title }) => !title)) throw fail('give each picture a title.');
      once(all.map(({ src }) => src));
      return all;
    }
    default: {
      const tidy = words(value ?? '');
      if (!tidy) {
        if (needed) throw fail('this can\'t be empty.');
        return kind === 'line' || kind === 'text' || kind === 'project' ? '' : undefined;
      }
      if (kind === 'link' && !link(tidy)) throw fail('this should be an address that starts with https://');
      if (kind === 'email' && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(tidy)) throw fail('this is not an email address.');
      if (kind === 'image' && !PICTURE.test(tidy)) throw fail('choose a picture.');
      if (kind === 'project' && !projectIds.includes(tidy)) throw fail('this project is not on the site.');
      return tidy;
    }
  }
}

/**
 * Takes what the browser sent for one section and gives back only what belongs there. What the form does not show, such
 * as a project's working model, is kept from the original.
 */
export function checkSection(section: Section, value: unknown, content: Content = {}): Content[Section] {
  const spec = sections[section];
  if (!spec) throw new ContentError('There is no such section.');
  const all = fullContent(content);
  const projectIds = all.projects.map(({ id }) => id);
  if (section === 'intro') return Object.fromEntries(spec.fields.map((field) => [field.key, clean(field, valueAt((value ?? {}) as object, field.key), projectIds)])) as unknown as Intro;
  if (!Array.isArray(value) || value.length > 60) throw new ContentError(`${spec.label}: up to 60 are possible.`);
  // They share one address, /?see=..., so no two may have the same. Jobs have their own.
  const taken = new Set(sectionIds.filter((other) => other !== section && other !== 'intro' && other !== 'jobs').flatMap((other) => (all[other] as object[]).map((item) => String(valueAt(item, sections[other].id)))));
  const items = value.map((raw: unknown) => {
    const item = (raw ?? {}) as Item;
    const id = item[spec.id];
    if (typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 40) throw new ContentError(`${spec.label}: one of them has no proper name.`);
    if (section !== 'jobs') {
      if (taken.has(id)) throw new ContentError(`${spec.label}: "${id}" is used twice.`);
      taken.add(id);
    }
    const before = (original[section] as object[]).find((one) => valueAt(one, spec.id) === id) as Item | undefined;
    let made: Item = before ? structuredClone(before) : { [spec.id]: id };
    delete made.hidden;
    if (section === 'projects' && !before) made = { ...made, question: `Tell me about ${String(item.company ?? 'this project')}.`.slice(0, 200), try: { kind: 'link' } };
    if (section === 'websites' && !before) made = { ...made, own: true, question: `I want a website like ${String(item.company ?? 'this one').split(',')[0]}.`.slice(0, 200), try: { kind: 'site' } };
    try {
      for (const field of fieldsFor(section, item)) made = withValue(made, field.key, clean(field, valueAt(item, field.key), projectIds));
    } catch (error) {
      if (error instanceof ContentError) error.message = `${String(item[spec.title] || `The new ${spec.one}`).slice(0, 60)}. ${error.message}`;
      throw error;
    }
    if (item.hidden === true) made.hidden = true;
    return made;
  });
  const names = items.map((item) => String(item[spec.id]));
  if (new Set(names).size !== names.length) throw new ContentError(`${spec.label}: one of them is in it twice.`);
  if (section === 'jobs' && new Set(items.map(({ company }) => company)).size !== items.length) throw new ContentError('Experience: two jobs have the same company. Add the role or place to one of them.');
  if (section !== 'websites' && !items.some(({ hidden }) => !hidden)) throw new ContentError(`${spec.label}: leave at least one on the site.`);
  return items as unknown as Content[Section];
}
