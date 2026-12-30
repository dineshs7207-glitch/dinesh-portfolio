import { certifications, education, jobs, person, projects, skills, videos, websites } from '@portfolio/profile';

/** What a place opens. */
export type Opens = { project: string } | { website: string } | { see: string } | { href: string } | { go: string } | 'talk' | 'resume' | 'booking';
/** One building on the map. */
export interface Spot { id: string; label: string; note: string; opens: Opens; x: number; z: number; size: number; colour: string }
export type AreaId = 'projects' | 'experience' | 'skills' | 'me' | 'education' | 'websites' | 'contact' | 'videos';
/** One block of the city: a part of the portfolio. `x` and `z` are its middle, `w` and `d` how wide and deep it is. */
export interface Area { id: AreaId; name: string; line: string; x: number; z: number; w: number; d: number; colour: string; spots: Spot[] }

export const ISLAND = { x: 0, z: 0.5, w: 134, d: 120 };
const COLOURS = ['#5b7df0', '#23964f', '#e08a2e', '#7c5ce6', '#1f93ad', '#d9527b', '#c99a1c'];
const first = (text: string) => text.split(/[,(]/)[0].trim();
const s = (n: number) => (n === 1 ? '' : 's');

type Plain = Omit<Spot, 'x' | 'z' | 'size' | 'colour'> & { colour?: string };
/** Spreads the buildings of a block evenly. More of them, added in the admin, stand closer and get smaller. */
function area(block: Omit<Area, 'spots'>, rows: number, plain: Plain[]): Area {
  const lines = Math.min(rows, plain.length);
  const across = Math.ceil(plain.length / Math.max(1, lines));
  const [gapX, gapZ] = [(block.w - 4) / Math.max(1, across), (block.d - 3) / Math.max(1, lines)];
  return {
    ...block,
    spots: plain.map((spot, i) => {
      const row = Math.floor(i / across);
      const inRow = Math.min(across, plain.length - row * across);
      return { colour: COLOURS[i % COLOURS.length], ...spot, x: block.x + ((i % across) - (inRow - 1) / 2) * gapX, z: block.z + 1 + (row - (lines - 1) / 2) * gapZ, size: Math.min(1, gapX / 10.2, gapZ / 10) };
    }),
  };
}

/** The map of the portfolio, from the same facts as the pages, so what is changed in the admin changes here. */
export function planOf(): Area[] {
  const ways: Plain[] = [
    { id: 'gmail', label: 'Email', note: person.email, opens: { href: `mailto:${person.email}` }, colour: '#d93025' },
    { id: 'linkedin', label: 'LinkedIn', note: 'Connect with me', opens: { href: person.linkedin }, colour: '#0a66c2' },
    { id: 'github', label: 'GitHub', note: 'My code', opens: { href: person.github }, colour: '#24292f' },
    { id: 'x', label: 'X', note: person.x.replace(/.*x\.com\//, '@'), opens: { href: person.x }, colour: '#0f1419' },
    { id: 'instagram', label: 'Instagram', note: person.instagram.replace(/.*instagram\.com\/([^/]+).*/, '@$1'), opens: { href: person.instagram }, colour: '#d62976' },
    { id: 'youtube', label: 'YouTube', note: person.youtube.replace(/.*youtube\.com\//, ''), opens: { href: person.youtube }, colour: '#e6002e' },
    { id: 'resume', label: 'Resume', note: 'Read or download it', opens: 'resume', colour: '#17213f' },
    ...(person.booking ? [{ id: 'booking', label: 'Book a meeting', note: 'Pick a day and a time', opens: 'booking' as const, colour: '#23964f' }] : []),
  ];
  const areas = [
    area({ id: 'projects', name: 'Projects', line: `${projects.length} building${s(projects.length)}, one for each project. Go into one to see it and try it.`, x: -21, z: -36, w: 78, d: 32, colour: '#5b7df0' }, 2,
      projects.map(({ id, company, title }) => ({ id, label: first(company), note: title, opens: { project: id } }))),
    area({ id: 'experience', name: 'Experience', line: 'A tower for every company. The newest is the tallest.', x: 42, z: -36, w: 36, d: 32, colour: '#e08a2e' }, 2,
      jobs.map(({ logo, company, role, dates }) => ({ id: `at-${logo}`, label: first(company), note: `${role}, ${dates}`, opens: { see: `at-${logo}` } }))),
    area({ id: 'skills', name: 'Skills', line: 'A garden of domes, one for each thing I work with.', x: -39, z: 2, w: 42, d: 32, colour: '#23964f' }, 3,
      skills.map(({ id, name, tools }) => ({ id, label: name, note: tools.slice(0, 3).map(([tool]) => tool).join(', '), opens: { see: id } }))),
    area({ id: 'me', name: 'Talk to me', line: 'The square in the middle. My hologram answers your questions.', x: 3, z: 2, w: 30, d: 32, colour: '#17213f' }, 1,
      [{ id: 'talk', label: `Talk to ${person.name.split(' ')[0]}`, note: 'Ask the AI version of me anything', opens: 'talk', colour: '#5b7df0' }]),
    area({ id: 'education', name: 'Education', line: 'Two campuses, and a balloon for every certificate.', x: 42, z: 2, w: 36, d: 32, colour: '#7c5ce6' }, 2, [
      ...certifications.map(({ id, title, issuer }) => ({ id, label: title, note: issuer, opens: { see: id } })),
      ...education.map(({ id, title, where }) => ({ id, label: title.split(' in ')[0], note: where, opens: { see: id } })),
    ]),
    area({ id: 'websites', name: 'Websites', line: 'Sample shops. Each one is a website you can walk into.', x: -42, z: 39, w: 36, d: 28, colour: '#1f93ad' }, websites.length > 3 ? 2 : 1,
      websites.map(({ id, company }) => ({ id, label: first(company), note: company.split(',').slice(1).join(',').trim() || 'A sample website', opens: { website: id } }))),
    area({ id: 'contact', name: 'Links and social', line: 'Everywhere you can find me, by the water.', x: 3, z: 39, w: 42, d: 28, colour: '#d62976' }, 2, ways),
    area({ id: 'videos', name: 'Videos', line: 'An open-air cinema for my YouTube channel.', x: 45, z: 39, w: 30, d: 28, colour: '#e6002e' }, 1,
      [{ id: 'cinema', label: 'Watch my videos', note: `${videos.length} video${s(videos.length)} and shorts`, opens: { go: '/videos' }, colour: '#e6002e' }]),
  ];
  return areas.filter(({ spots }) => spots.length);
}
