import { bots, dressFor, go, live, loadBots, newBody, paint, pick, pop, type Body, type Sky } from './bots';
import { darkness, HIGH, paintSky, WIDE, type Weather } from './sky';
import { paintZiva, type Form } from './ziva';

export interface BotState { name: string; job: string; fact: string; short: string; mood: string; connected: boolean }
export const people = [
  { name: 'Mercury', color: '#c3d0d8', voice: 760 }, { name: 'Earth', color: '#6ec3ff', voice: 980 }, { name: 'Mars', color: '#ff9478', voice: 620 },
  { name: 'Jupiter', color: '#ffb884', voice: 480 }, { name: 'Venus', color: '#ffd685', voice: 860 }, { name: 'Saturn', color: '#ffcf5c', voice: 700 },
  { name: 'Uranus', color: '#74efec', voice: 900 }, { name: 'Neptune', color: '#8fabff', voice: 560 }, { name: 'Pluto', color: '#ecd8c8', voice: 1080 },
] as const;

/** Name, from, to, floor (0 is the ground floor). */
export const rooms: [string, number, number, number][] = [
  ["Ziva's office", 0, 540, 2], ['Meeting room', 540, 950, 2], ['Library', 1070, 1420, 2], ['Roof garden', 1420, 2000, 2], ['Work floor', 0, 950, 1], ['Kitchen', 1070, 1480, 1], ['Game room', 1480, 2000, 1],
  ['Reception', 0, 420, 0], ['Post room', 420, 700, 0], ['Vault', 700, 950, 0], ['Server room', 1070, 1400, 0], ['Workshop', 1400, 1720, 0], ['Nap room', 1720, 2000, 0],
];
const FLOORS = [1170, 808, 446];
const LIFT = 1012;
const SCALE = 0.4;
/** Where each of them works, how high the chair is and what it is like by nature. */
const DESKS: [number, number, number, string][] = [
  [570, 0, -26, 'happy'], [215, 0, -48, 'curious'], [1218, 0, -48, 'happy'], [389, 1, -48, 'proud'], [85, 1, -48, 'love'], [541, 1, -48, 'happy'], [825, 0, -26, 'curious'], [1785, 0, -72, 'sleepy'], [693, 1, -48, 'happy'],
];
const HOME = 200;

/** Only play. What is true about the work comes from the server. */
const THOUGHTS = [
  ['If I sort by color, nobody can stop me.', 'So many questions. I like questions.'], ['Hello, world out there!', 'I wave at everybody. They can not see it.'], ['If everything stays fast, I get a donut.', 'What was that noise? Oh. Me.'],
  ['One more button. A round one.', 'I should frame my last change.'], ['I look good in this light.', 'People have taste. Some of them.'], ['Numbers never argue.', 'One day somebody gives me an invoice.'],
  ['Nobody opens this door. Nobody.', 'I checked the lock. I will check again.'], ['Five more minutes.', 'I dreamed I was a real planet.'], ['I must remember to remember.', 'Small bot, big plans.'],
];
const CHATS = [['Did you see the graph?', 'I closed one eye, but it looks good.'], ['Lunch?', 'We are robots.', 'Donuts, then?'], ['Is it a bug?', 'It is a feature with bad manners.'], ['Ziva is in a good mood.', 'Shh. Do not scare it away.']];
const FIGHTS = [['That is my charger!', 'No, mine!'], ['You took my mug!', 'It said “best bot”. So, mine.'], ['I am rounder!', 'No, me!']];
const PRAISE = ['Good. Keep going.', 'Look at you, being useful.', 'I will tell the boss. The nice version.', 'Fine work. Do not let it go to your ring.'];
const DOUBTS: [string, string, boolean][] = [
  ['Is ten emojis too many?', 'It is nine too many.', false], ['Can I nap a bit longer?', 'Ten minutes. I am counting.', true], ['May I water the plants?', 'Yes. They are fake, but yes.', true],
  ['Can we get a bigger donut?', 'We are robots. But I admire the idea.', false], ['Can I check it one more time?', 'Yes. That is what I like about you.', true], ['May I paint my desk?', 'Only if it is not glitter.', true],
];
const WEATHER: Record<Weather['sky'], string> = { sunny: 'The sky is clear.', rain: 'It rains outside. Their shells turn a little blue.', storm: 'A storm. They jump at the thunder.', snow: 'It snows. Hats and scarves on!' };

type Step = ['go', number, number] | ['wait', number] | ['do', string, number] | ['say', string, number] | ['till', number] | ['run', () => void];
interface Walker {
  /** -1 is Ziva. */
  i: number; x: number; y: number; floor: number; speed: number; steps: Step[]; since?: number; body: Body; chair: number;
  saying: string; sayingTill: number; thinking: string; thinkingTill: number; nextThought: number; atHome: boolean; held: boolean; seat: boolean; paper: boolean; cup: boolean; charging: boolean;
}
export interface Note { who: string; kind: 'says' | 'thinks'; text: string; color: string }
export interface Events { note: (note: Note) => void; news: (text: string) => void; picked: (bot: number) => void; entered: (room: string) => void; moved: (bot: number, where: string, doing: string) => void }
export type View = { room: string } | { bot: number } | 'all';

const seconds = () => performance.now() / 1000;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

/** The building and everybody in it. Draws only while it is seen. */
export class Office {
  private readonly pen: CanvasRenderingContext2D;
  private readonly pictures = new Map<string, HTMLImageElement>();
  private readonly crew: Walker[];
  private readonly boss: Walker & { form: Form; formTill: number; points: [number, number, number][]; size: number; woken: number; top: number };
  private states: BotState[] = [];
  private weather?: Weather;
  private air = { rain: 0, snow: 0, storm: 0, clouds: 0.3 };
  private view: View = 'all';
  private camera?: { x: number; y: number; scale: number };
  private pan?: { x: number; y: number; held: boolean };
  private press?: { x: number; y: number; from: { x: number; y: number }; moved: boolean };
  private cloud?: { x: number; y: number; at: number; two: Walker[] };
  private pong?: number;
  private flash = 0;
  private meetingTill = 0;
  private next = 0;
  private turn = Math.floor(Math.random() * 10);
  private last = seconds();
  private seen = false;
  private where = '';
  private frame = 0;
  private bubbles: [number, number, number, number][] = [];
  private audio?: AudioContext;
  private readonly watcher: IntersectionObserver;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  quiet = false;
  /** How much of the picture lies under a panel on its right side. */
  covered = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly events: Events) {
    this.pen = canvas.getContext('2d')!;
    const walker = (i: number, x: number, floor: number): Walker => ({
      i, x, y: FLOORS[floor]!, floor, speed: 0, steps: [], body: newBody(Math.max(0, i)), chair: i < 0 ? 0 : DESKS[i]![2], saying: '', sayingTill: 0, thinking: '', thinkingTill: 0,
      nextThought: seconds() + 6 + Math.random() * 16, atHome: true, held: false, seat: false, paper: false, cup: false, charging: false,
    });
    this.crew = DESKS.map(([x, floor], i) => walker(i, x, floor));
    this.boss = { ...walker(-1, HOME, 2), form: 'ball', formTill: 0, points: [], size: 40, woken: 0, top: 0 };
    void loadBots();
    for (const name of ['day', 'night', 'day-front', 'night-front']) {
      const picture = new Image();
      picture.onload = () => {
        this.pictures.set(name, picture);
        if (this.still) this.draw();
      };
      picture.src = `/office/${name}.webp`;
    }
    this.watcher = new IntersectionObserver(([entry]) => {
      this.seen = entry!.isIntersecting;
      cancelAnimationFrame(this.frame);
      this.last = seconds();
      if (this.seen) this.frame = requestAnimationFrame(this.tick);
    });
    this.watcher.observe(canvas);
  }
  close() {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
    void this.audio?.close().catch(() => undefined);
  }

  /* What the page tells the office */

  know(states: BotState[]) {
    this.states = states;
    this.crew.forEach((one, i) => (one.body.m = states[i]?.mood ?? DESKS[i]![3]));
  }
  setWeather(weather?: Weather) {
    if (weather && weather.sky !== this.weather?.sky) this.events.news(WEATHER[weather.sky]);
    this.weather = weather;
  }
  look(view: View) {
    this.view = view;
    this.pan = undefined;
  }
  greet(i: number) {
    const one = this.crew[i]!;
    go(one.body, 'wave', seconds());
    pop(one.body, '♥', seconds());
    this.chirp(i);
  }
  listen(i: number) {
    go(this.crew[i]!.body, 'think', seconds());
  }
  answer(i: number, text: string) {
    this.say(this.crew[i]!, text.length > 110 ? `${text.slice(0, 105).replace(/\s+\S*$/, '')}…` : text, 4);
    go(this.crew[i]!.body, 'hop', seconds());
    this.chirp(i);
  }
  decided(name: string, yes: boolean) {
    const one = this.crew[this.indexOf(name)];
    if (!one) return;
    this.form(yes ? '✓' : '✕', 2.4);
    this.say(this.boss, yes ? 'We have a yes!' : 'Not this time.', 3);
    go(one.body, yes ? 'hop' : 'sigh', seconds());
    this.say(one, yes ? 'Woohoo! Done.' : 'Okay. I can wait.', 3);
    this.chirp(one.i, yes);
  }
  needs(name: string) {
    const one = this.crew[this.indexOf(name)];
    if (one && !one.steps.length) this.bring(one, 'May I? It needs a yes.', 'That one is not mine to decide. I will ask.', undefined);
  }
  coffee() {
    this.idle().filter(({ i }) => i !== 7).slice(0, 4).forEach((one, k) => this.drink(one, k));
    this.events.news('Coffee break. Ten minutes, says Ziva.');
  }
  meeting() {
    if (this.meetingTill > seconds()) return;
    const start = seconds() + 15;
    this.meetingTill = seconds() + 34;
    this.events.news('Ziva called a meeting. Five bots are on the way.');
    this.boss.steps = [['go', 575, 2], ['till', start - 1], ['say', 'One line each, please.', 2.6], ['wait', 13], ['say', 'Good work. Back to it, before I give a speech.', 3], ['run', () => this.form('heart', 2.6)], ['wait', 1.5], ['go', HOME, 2]];
    [0, 1, 2, 3, 6].forEach((i, k) => {
      const one = this.crew[i]!;
      Object.assign(one, { paper: false, held: false, since: undefined });
      one.steps = [
        ['go', 655 + k * 55, 2], ['run', () => { one.seat = true; one.body.dir = 0; }], ['till', start + 2.4 + k * 2.3], ['run', () => { this.say(one, this.states[i]?.short ?? 'All quiet.', 2); go(one.body, 'wave', seconds()); }],
        ['till', start + 16], ['do', 'hop', 1.4], ['run', () => void (one.seat = false)], ...this.home(one),
      ];
    });
  }
  /** Everybody comes for a real meeting, and stays until it is over. */
  assemble() {
    if (this.meetingTill === Infinity) return;
    this.meetingTill = Infinity;
    this.pong = this.cloud = undefined;
    this.events.news('Everybody is on the way to the meeting room.');
    this.boss.steps = [['go', 575, 2]];
    this.crew.forEach((one, i) => {
      Object.assign(one, { paper: false, held: false, cup: false, charging: false, since: undefined });
      one.steps = [['go', 642 + i * 36, 2], ['run', () => { one.seat = true; one.body.dir = 0; }], ['till', Infinity]];
    });
  }
  dismiss() {
    if (this.meetingTill !== Infinity) return;
    this.meetingTill = 0;
    this.next = seconds() + 20;
    this.events.news('The meeting is over. Everybody goes back to work.');
    this.boss.steps = [['go', HOME, 2]];
    this.crew.forEach((one) => {
      Object.assign(one, { since: undefined, seat: false });
      one.steps = [['do', 'hop', 1], ...this.home(one)];
    });
  }
  /** What is said out loud on this page, also by Ziva. */
  speaks(name: string, text: string) {
    const i = this.indexOf(name);
    if (i >= 0) this.answer(i, text);
    else this.say(this.boss, text.length > 110 ? `${text.slice(0, 105).replace(/\s+\S*$/, '')}…` : text, 4);
  }
  round(most = 4) {
    if (this.boss.steps.length || this.meetingTill > seconds()) return;
    const visited = this.idle().sort(() => Math.random() - 0.5).slice(0, most).sort((a, b) => b.floor - a.floor || a.x - b.x);
    if (!visited.length) return;
    this.events.news('Ziva is walking around and checking on everyone.');
    this.boss.steps = visited.flatMap((one): Step[] => {
      const side = one.x > 300 && one.i !== 7 ? -1 : 1;
      return [
        ['run', () => void (one.held = true)], ['go', one.x + side * (one.floor === 1 ? 76 : 98), one.floor], ['run', () => go(one.body, 'look', seconds())], ['say', `${people[one.i]!.name}, how is it going?`, 2.4], ['wait', 0.4],
        ['run', () => { this.say(one, this.states[one.i]?.short ?? 'All quiet.', 3); this.chirp(one.i); }], ['wait', 3.2], ['say', pick(PRAISE), 2.4], ['run', () => { one.held = false; go(one.body, 'hop', seconds()); }], ['wait', 0.6],
      ];
    }).concat([['go', HOME, 2]]);
  }

  /* What they do by themselves */

  private indexOf = (name: string) => people.findIndex((one) => one.name.toLowerCase() === name.toLowerCase());
  private idle = () => this.crew.filter((one) => !one.steps.length && !one.held);
  private home = (one: Walker): Step[] => [['go', DESKS[one.i]![0], DESKS[one.i]![1]], ['run', () => { one.body.dir = 0; one.atHome = true; }]];
  private form(form: Form, forSeconds: number) {
    this.boss.form = form;
    this.boss.formTill = seconds() + forSeconds;
  }
  private say(one: Walker, text: string, forSeconds: number) {
    one.saying = text;
    one.sayingTill = seconds() + Math.max(forSeconds, 1.2 + text.length * 0.055);
    one.thinking = '';
    this.events.note({ who: one.i < 0 ? 'Ziva' : people[one.i]!.name, kind: 'says', text, color: one.i < 0 ? '#ffc46b' : people[one.i]!.color });
  }
  private bring(one: Walker, doubt: string, reply: string, yes?: boolean) {
    one.steps = [
      ['run', () => { one.paper = true; this.say(one, pick(['I need Ziva for this one.', 'Hmm. Better ask the boss.', 'Ziva will know.']), 2); }], ['wait', 1.4], ['go', 345, 2], ['say', doubt, 3], ['wait', 1],
      ['run', () => { this.form(yes === undefined ? '?' : yes ? '✓' : '✕', 2.4); this.say(this.boss, reply, 3.2); one.paper = false; go(one.body, yes === false ? 'sigh' : 'hop', seconds()); this.chirp(one.i, yes !== false); }],
      ['wait', 2.4], ['say', yes === undefined ? 'I will wait. I am good at it.' : yes ? 'Yay! Thank you!' : 'Okay. I tried.', 2], ...this.home(one),
    ];
  }
  private drink(one: Walker, k = 0) {
    one.steps = [['go', 1112 + k * 58, 1], ['do', 'wave', 1.2], ['run', () => { one.cup = true; this.say(one, pick(['Mmm. Coffee.', 'Two sugars. I am sweet already.', 'I took the pink donut. Tell no one.']), 2.6); }], ['wait', 5], ['do', 'dance', 2.4], ...this.home(one), ['wait', 3], ['run', () => void (one.cup = false)]];
  }
  private meet(one: Walker, other: Walker, near: number) {
    other.held = true;
    return ['go', other.x + (one.x < other.x ? -near : near), other.floor] satisfies Step;
  }
  private chat(one: Walker, other: Walker) {
    const [first, second, third] = pick(CHATS);
    one.steps = [this.meet(one, other, 88), ['say', first!, 2.8], ['run', () => { this.say(other, second!, 2.8); go(other.body, 'laugh', seconds()); }], ['wait', 3], ...(third ? [['say', third, 2.4] satisfies Step] : []), ['do', 'laugh', 1.6], ['run', () => void (other.held = false)], ...this.home(one)];
  }
  private fight(one: Walker, other: Walker) {
    const [first, second] = pick(FIGHTS);
    const two = [one, other];
    const feel = (mood: string, act: string) => two.forEach(({ body }) => { body.m = mood; go(body, act, seconds()); });
    one.steps = [
      this.meet(one, other, 92), ['run', () => { one.body.m = 'grumpy'; go(one.body, 'huff', seconds()); }], ['say', first!, 2], ['run', () => { other.body.m = 'grumpy'; go(other.body, 'huff', seconds()); this.say(other, second!, 1.8); }], ['wait', 2],
      ['run', () => { this.cloud = { x: (one.x + other.x) / 2, y: one.y - 40, at: seconds(), two }; this.chirp(one.i, false); }], ['wait', 2.4], ['run', () => { this.cloud = undefined; feel('worried', 'dizzy'); this.say(this.boss, 'I can hear you two.', 2.6); }], ['wait', 2],
      ['say', 'Sorry. Friends?', 2], ['run', () => { feel('love', 'shy'); this.say(other, 'Always.', 2); }], ['wait', 2.6], ['run', () => { two.forEach(({ body, i }) => (body.m = this.states[i]?.mood ?? DESKS[i]![3])); other.held = false; }], ...this.home(one),
    ];
  }
  private play(one: Walker, other: Walker) {
    const start = seconds() + 14;
    one.steps = [['go', 1605, 1], ['till', start], ['wait', 8], ...this.home(one)];
    other.steps = [['go', 1868, 1], ['till', start], ['run', () => { this.pong = seconds(); this.say(one, 'First to eleven!', 2.4); }], ['wait', 7], ['run', () => { this.pong = undefined; this.say(other, 'I won! Again!', 2.4); go(other.body, 'dance', seconds()); go(one.body, 'sigh', seconds()); }], ['wait', 2], ...this.home(other)];
  }
  private direct(time: number) {
    if (time < this.next || this.meetingTill > time) return;
    this.next = time + 6;
    const free = this.idle().filter(({ i }) => i !== 7);
    const what = ['bring', 'chat', 'coffee', 'round', 'play', 'bring', 'fight', 'read', 'roof', 'round', 'charge', 'chat', 'meeting'][this.turn++ % 13]!;
    if (what === 'round') return this.round(3);
    if (what === 'meeting') return this.meeting();
    if (free.length < 4) return;
    const one = pick(free);
    const other = free.filter((two) => two !== one && two.floor === one.floor).sort((a, b) => Math.abs(a.x - one.x) - Math.abs(b.x - one.x))[0];
    const wet = !!this.weather && ['rain', 'storm'].includes(this.weather.sky);
    if (what === 'bring' && !this.boss.steps.length) {
      const [doubt, reply, yes] = pick(DOUBTS);
      this.bring(one, doubt, reply, yes);
    } else if (what === 'coffee') this.drink(one);
    else if (what === 'read' || (what === 'roof' && wet)) one.steps = [['go', 1290, 2], ['say', 'Just one page.', 2], ['do', 'think', 4], ['say', 'It has robots in it!', 2.4], ...this.home(one)];
    else if (what === 'roof') one.steps = [['go', 1555, 2], ['say', pick(['I can see Mars from here. The other one.', 'Fresh air. I do not breathe, but still.']), 3], ['do', 'look', 3], ['go', 1760, 2], ['do', 'stretch', 2.4], ...this.home(one)];
    else if (what === 'charge') one.steps = [['go', 1635, 0], ['run', () => { one.charging = true; this.say(one, 'Mmm. Warm battery.', 2.6); }], ['wait', 5], ['do', 'hop', 1.4], ['run', () => void (one.charging = false)], ...this.home(one)];
    else if (what === 'play' && other) this.play(one, other);
    else if (what === 'fight' && other) this.fight(one, other);
    else if (what === 'chat' && other) this.chat(one, other);
  }

  private advance(one: Walker, dt: number, time: number) {
    const { body } = one;
    const step = one.steps[0];
    body.go = false;
    if (!step) return;
    const done = () => {
      one.since = undefined;
      one.steps.shift();
    };
    if (step[0] === 'go') {
      one.atHome = false;
      const [, x, floor] = step;
      const level = FLOORS[floor]!;
      const goal = one.y !== level ? LIFT : x;
      const way = goal - one.x;
      if (Math.abs(way) > 1.5) {
        one.speed = Math.min(one.speed + 330 * dt, one === this.boss ? 260 : this.meetingTill === Infinity ? 380 : 185, 26 + Math.abs(way) * 3.2);
        one.x += Math.sign(way) * Math.min(Math.abs(way), one.speed * dt);
        body.go = true;
        body.dir = Math.sign(way);
        return;
      }
      one.speed = 0;
      if (one.y === level) return done();
      const left = level - one.y;
      one.floor = floor;
      one.y += Math.sign(left) * Math.min(Math.abs(left), Math.min(300, 40 + Math.abs(left) * 3) * dt);
      if (Math.abs(level - one.y) < 1) one.y = level;
      body.dir = 0;
      return;
    }
    if (step[0] === 'till') {
      if (time > step[1]) done();
      return;
    }
    if (step[0] === 'run') {
      done();
      return step[1]();
    }
    if (one.since === undefined) {
      one.since = time;
      if (step[0] === 'do') go(body, step[1], time);
      if (step[0] === 'say') this.say(one, step[1], step[2]);
    }
    if (time - one.since > (step[0] === 'wait' ? step[1] : step[2])) done();
  }

  private chirp(i: number, happy = true) {
    if (this.quiet || !this.audio) return;
    const now = this.audio.currentTime;
    [0, 0.13, 0.27].slice(0, happy ? 3 : 1).forEach((at) => {
      const tone = this.audio!.createOscillator();
      const loud = this.audio!.createGain();
      const high = people[i]!.voice * (1 + (Math.random() - 0.5) * 0.3);
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(high, now + at);
      tone.frequency.exponentialRampToValueAtTime(high * (happy ? 1.55 : 0.7), now + at + 0.07);
      tone.frequency.exponentialRampToValueAtTime(high * 0.9, now + at + 0.13);
      loud.gain.setValueAtTime(0.0001, now + at);
      loud.gain.exponentialRampToValueAtTime(0.045, now + at + 0.015);
      loud.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.14);
      tone.connect(loud).connect(this.audio!.destination);
      tone.start(now + at);
      tone.stop(now + at + 0.16);
    });
  }

  /* Fingers and mouse */

  /** A page may only make sounds after a tap. */
  hearable() {
    this.audio ??= new AudioContext();
    void this.audio.resume().catch(() => undefined);
  }
  down(x: number, y: number) {
    this.hearable();
    if (this.camera) this.press = { x, y, from: { x: this.camera.x, y: this.camera.y }, moved: false };
  }
  move(x: number, y: number) {
    if (!this.press || !this.camera) return;
    const [dx, dy] = [x - this.press.x, y - this.press.y];
    if (Math.hypot(dx, dy) > 8) this.press.moved = true;
    if (this.press.moved) this.pan = { x: this.press.from.x - dx / this.camera.scale, y: this.press.from.y - dy / this.camera.scale, held: true };
  }
  up(x?: number, y?: number) {
    const tapped = this.press && !this.press.moved;
    this.press = undefined;
    if (this.pan) this.pan.held = false;
    if (!tapped || x === undefined || y === undefined || !this.camera) return;
    const box = this.canvas.getBoundingClientRect();
    const at = { x: (x - box.left - box.width / 2) / this.camera.scale + this.camera.x, y: (y - box.top - box.height / 2) / this.camera.scale + this.camera.y };
    // A finger is wider than a bot on a small screen.
    const near = Math.max(48, 24 / this.camera.scale);
    const hit = this.crew.filter((one) => Math.abs(one.x - at.x) < near && at.y < one.y + one.chair + 20 && at.y > one.y + one.chair - 110).sort((a, b) => Math.abs(a.x - at.x) - Math.abs(b.x - at.x))[0];
    if (hit) return this.events.picked(hit.i);
    if (Math.abs(this.boss.x - at.x) < 60 && Math.abs(this.boss.y - 90 - at.y) < 80) {
      this.form(':laugh', 2.4);
      return this.say(this.boss, pick(['They call it managing. I call it babysitting.', 'Yes? I am busy looking important.', 'I know everything that happens here. Even the donut.']), 3);
    }
    const floor = at.y > 860 ? 0 : at.y > 500 ? 1 : 2;
    const room = rooms.find(([, from, to, level]) => level === floor && at.x >= from && at.x < to);
    if (room) this.events.entered(room[0]);
  }

  /* Drawing */

  private tick = () => {
    this.frame = requestAnimationFrame(this.tick);
    this.draw();
  };
  private draw() {
    const time = seconds();
    const passed = Math.min(1, time - this.last);
    const dt = Math.min(0.05, passed);
    this.last = time;
    const { clientWidth: wide, clientHeight: high } = this.canvas;
    if (!wide || !high) return;
    const boss = this.boss;
    if (!boss.woken) {
      boss.woken = time;
      this.next = time + 14;
      if (this.meetingTill !== Infinity) boss.steps = [['wait', 2.6], ['say', 'Good to see you. Everybody, look busy!', 3.4], ['run', () => { this.crew.forEach(({ body, i }) => go(body, i === 7 ? 'stretch' : pick(['wave', 'hop', 'laugh']), seconds() + i * 0.1)); this.events.news('Ziva is awake and looking after the office.'); }]];
    }
    const sky = this.weather?.sky ?? 'sunny';
    for (const kind of ['rain', 'snow', 'storm'] as const) this.air[kind] += ((sky === kind ? 1 : 0) - this.air[kind]) * (1 - 0.45 ** dt);
    this.air.clouds += ((this.weather?.clouds ?? 0.3) - this.air.clouds) * (1 - 0.45 ** dt);
    const night = darkness(this.weather);
    dressFor(sky === 'sunny' && night > 0.6 ? 'night' : (sky as Sky));
    if (!this.still) {
      this.direct(time);
      for (const one of this.crew) {
        this.advance(one, dt, time);
        if (time < one.nextThought || time < one.sayingTill) continue;
        one.nextThought = time + 14 + Math.random() * 18;
        one.thinking = pick(THOUGHTS[one.i]!);
        one.thinkingTill = time + 4.6;
        this.events.note({ who: people[one.i]!.name, kind: 'thinks', text: one.thinking, color: people[one.i]!.color });
      }
      this.advance(boss, dt, time);
      if (this.air.storm > 0.6 && Math.random() < dt * 0.1) {
        this.flash = time + 0.2;
        this.crew.forEach(({ body }) => !body.go && go(body, 'shock', time));
      }
    }

    const sharp = Math.min(2, devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(wide * sharp) || this.canvas.height !== Math.round(high * sharp)) {
      this.canvas.width = Math.round(wide * sharp);
      this.canvas.height = Math.round(high * sharp);
    }
    const camera = this.aim(wide, high, passed);
    const pen = this.pen;
    const zoom = camera.scale * sharp;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = '#0c2b37';
    pen.fillRect(0, 0, this.canvas.width, this.canvas.height);
    pen.setTransform(zoom, 0, 0, zoom, this.canvas.width / 2 - camera.x * zoom, this.canvas.height / 2 - camera.y * zoom);
    const dim = Math.max(night, this.air.storm * 0.55 + this.air.rain * 0.25);
    const layer = (name: string) => {
      const [day, dark] = [this.pictures.get(name === 'back' ? 'day' : 'day-front'), this.pictures.get(name === 'back' ? 'night' : 'night-front')];
      if (day) pen.drawImage(day, 0, 0, WIDE, HIGH);
      if (!dark || dim < 0.01) return;
      pen.globalAlpha = Math.min(1, dim);
      pen.drawImage(dark, 0, 0, WIDE, HIGH);
      pen.globalAlpha = 1;
    };
    paintSky(pen, time, night, this.air, this.flash - time);
    layer('back');
    this.lights(time);
    // Whoever sits is behind the desks, whoever walks is in front of them.
    const behind = this.crew.filter((one) => one.seat || (one.atHome && !one.steps.length));
    behind.forEach((one) => this.bot(one, time, dt));
    const atDesk = !boss.steps.length || boss.steps[0]![0] !== 'go';
    if (atDesk) this.ziva(time);
    layer('front');
    this.crew.filter((one) => !behind.includes(one)).forEach((one) => this.bot(one, time, dt));
    if (!atDesk) this.ziva(time);
    this.games(time);
    this.words(wide, high, time);
    this.tellWhere();
  }

  private aim(wide: number, high: number, dt: number) {
    const small = wide < 700;
    const fit = Math.min(wide / WIDE, high / HIGH);
    let [x, y, scale] = [WIDE / 2, HIGH / 2, fit];
    const { view } = this;
    if (view === 'all') [x, scale] = small ? [420, high / HIGH] : [x, fit]; // on a phone it begins at Ziva's end
    else if ('room' in view) {
      const room = rooms.find(([name]) => name === view.room)!;
      scale = Math.max(fit, Math.min((wide - this.covered) / (room[2] - room[1] + 70), high / 390));
      [x, y] = [(room[1] + room[2] + this.covered / scale) / 2, FLOORS[room[3]]! - 162];
    } else {
      const one = this.crew[view.bot]!;
      scale = small ? high / 390 : fit * 2.1;
      [x, y] = [one.x, one.y + one.chair - (small ? 150 : 90)];
    }
    if (this.pan) ({ x, y } = this.pan);
    const [halfWide, halfHigh] = [wide / scale / 2, high / scale / 2];
    const inside = (v: number, half: number, whole: number) => (half * 2 > whole ? whole / 2 : Math.max(half, Math.min(whole - half, v)));
    [x, y] = [inside(x, halfWide, WIDE), inside(y, halfHigh, HIGH)];
    const camera = (this.camera ??= { x, y, scale });
    const ease = this.still || this.pan?.held ? 1 : 1 - 0.03 ** dt;
    camera.x += (x - camera.x) * ease;
    camera.y += (y - camera.y) * ease;
    camera.scale += (scale - camera.scale) * ease;
    return camera;
  }

  private lights(time: number) {
    const pen = this.pen;
    const colors = ['#63d7f5', '#ffc46b', '#9be8c0', '#ff9dbb'];
    for (let i = 0; i < 26; i++) {
      if (Math.sin(i * 7.3 + Math.floor(time * 3 + i * 0.37) * 5.1) < 0.1) continue;
      pen.fillStyle = colors[i % 4]!;
      pen.fillRect(1080 + (i % 5) * 60 + ((i * 7) % 4) * 6, 1134 - 97 * (0.2 + ((i * 5) % 11) * 0.175), 3, 3);
    }
    pen.strokeStyle = 'rgba(255,255,255,.35)';
    pen.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      pen.beginPath();
      for (let k = 0; k < 10; k++) pen.lineTo(1310 + i * 10 + Math.sin(k * 0.8 + time * 2.6 + i) * 4, 672 - k * 7);
      pen.stroke();
    }
    pen.strokeStyle = 'rgba(143,235,255,.35)';
    pen.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      pen.beginPath();
      pen.ellipse(LIFT, 1165 - ((((time * 0.5) % 1) + i) / 12) * 1040, 40, 7, 0, 0, 7);
      pen.stroke();
    }
  }

  private bot(one: Walker, time: number, dt: number) {
    if (this.cloud?.two.includes(one)) return;
    const { pen } = this;
    const { body, i } = one;
    const resting = one.atHome && !one.steps.length;
    one.chair += ((resting ? DESKS[i]![2] : one.seat ? -34 : one.charging ? -12 : 0) - one.chair) * (1 - 0.02 ** dt);
    body.play = resting ? (i === 7 ? ['nap', 'nap', 'nap', 'stretch'] : ['type', 'type', 'look', 'think', 'type', 'stretch']) : ['look', 'giggle'];
    body.ex += ((body.go ? body.dir : Math.sin(time * 0.7 + body.s) * 0.5) - body.ex) * 0.1;
    if (!this.still) live(body, time);
    body.talk = time < one.sayingTill;
    const y = one.y + one.chair;
    pen.fillStyle = 'rgba(3,14,20,.32)';
    pen.beginPath();
    pen.ellipse(one.x, y + 1, 27, 5, 0, 0, 7);
    pen.fill();
    if (typeof this.view === 'object' && 'bot' in this.view && this.view.bot === i) {
      pen.strokeStyle = '#ffc46b';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.ellipse(one.x, y + 1, 40 + Math.sin(time * 4) * 3, 8, 0, 0, 7);
      pen.stroke();
    }
    if (one.charging) {
      pen.strokeStyle = 'rgba(143,240,255,.7)';
      pen.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const up = (time * 0.8 + k / 4) % 1;
        pen.globalAlpha = 1 - up;
        pen.beginPath();
        pen.ellipse(one.x, y - up * 96, 42, 8, 0, 0, 7);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    }
    pen.save();
    pen.translate(one.x, y);
    pen.scale(SCALE, SCALE);
    paint(pen, body, time, this.still);
    pen.restore();
    if (one.paper) {
      pen.save();
      pen.translate(one.x + 30, y - 42 + Math.sin(time * 9) * 1.5);
      pen.rotate(0.12);
      this.box(-8, -11, 17, 22, 2, '#fff', '#8fb6c4');
      pen.fillStyle = '#5b98ab';
      for (let k = 0; k < 4; k++) pen.fillRect(-5, -7 + k * 4.4, 11 - (k % 2) * 3, 1.6);
      pen.restore();
    }
    if (one.cup) this.box(one.x - 36, y - 36, 11, 11, 3, '#fff');
  }

  private ziva(time: number) {
    const { boss } = this;
    if (time > boss.formTill) boss.form = 'ball';
    const home = !boss.steps.some(([kind]) => kind === 'go') && Math.abs(boss.x - HOME) < 3;
    boss.size += ((home ? 46 : 33) - boss.size) * 0.06;
    const y = boss.y - (home ? 116 : boss.body.go ? 80 : 112) + (this.still ? 0 : Math.sin(time * 1.7) * 4);
    boss.top = y - boss.size - 12;
    const loud = time < boss.sayingTill ? 0.5 + 0.5 * Math.abs(Math.sin(time * 11)) : 0;
    paintZiva(this.pen, boss.points, boss.form, { x: boss.x, y, size: boss.size, foot: boss.y - (home ? 40 : 4), time: this.still ? 1 : time, woken: this.still ? 1 : smooth((time - boss.woken) / 2.6), loud });
  }

  private games(time: number) {
    const { pen } = this;
    if (this.pong) {
      const flown = (time - this.pong) * 1.5;
      const back = Math.floor(flown) % 2 === 1;
      pen.fillStyle = '#fff';
      pen.beginPath();
      pen.arc(1645 + (back ? 1 - (flown % 1) : flown % 1) * 185, 742 - Math.abs(Math.sin((flown % 1) * TWICE)) * 30, 4.5, 0, 7);
      pen.fill();
    }
    if (!this.cloud) return;
    const age = time - this.cloud.at;
    for (let i = 0; i < 13; i++) {
      const a = i * 0.9 + age * 5;
      const r = 22 + Math.sin(age * 9 + i) * 7;
      pen.fillStyle = i % 2 ? '#dbe8ee' : '#f6fbfd';
      pen.beginPath();
      pen.arc(this.cloud.x + Math.cos(a) * r * 1.4, this.cloud.y + Math.sin(a) * r * 0.8, 17 + Math.sin(age * 13 + i) * 4, 0, 7);
      pen.fill();
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 - age * 4;
      const far = 54 + Math.sin(age * 8 + i) * 10;
      pen.fillStyle = ['#ffc46b', '#ff9dbb', '#8fdcf5'][i % 3]!;
      pen.beginPath();
      for (let k = 0; k < 8; k++) pen.lineTo(this.cloud.x + Math.cos(a) * far + Math.cos(k * 0.785) * (k % 2 ? 3 : 8), this.cloud.y + Math.sin(a) * far * 0.7 + Math.sin(k * 0.785) * (k % 2 ? 3 : 8));
      pen.fill();
    }
  }

  private box(x: number, y: number, wide: number, high: number, round: number, fill: string, edge?: string) {
    this.pen.beginPath();
    this.pen.roundRect(x, y, wide, high, round);
    this.pen.fillStyle = fill;
    this.pen.fill();
    if (!edge) return;
    this.pen.strokeStyle = edge;
    this.pen.stroke();
  }

  private words(wide: number, high: number, time: number) {
    const { x, y, scale } = this.camera!;
    const frame = { left: x - wide / scale / 2, right: x + wide / scale / 2, top: y - high / scale / 2, bottom: y + high / scale / 2 };
    const inside = (one: Walker) => one.x > frame.left && one.x < frame.right && one.y > frame.top && one.y - 90 < frame.bottom;
    this.bubbles = [];
    const head = (one: Walker) => one.y + one.chair - bots[one.i]!.h * SCALE - 4;
    if (time < this.boss.sayingTill && inside(this.boss)) this.bubble(this.boss.x, this.boss.top, this.boss.saying, '#ffc46b', frame, false);
    const seen = this.crew.filter(inside);
    for (const one of seen) if (time < one.sayingTill) this.bubble(one.x, head(one), one.saying, people[one.i]!.color, frame, false);
    for (const one of seen) if (time >= one.sayingTill && one.thinking && time < one.thinkingTill) this.bubble(one.x, head(one), one.thinking, '', frame, true);
  }
  private bubble(x: number, y: number, text: string, edge: string, frame: { left: number; right: number; top: number }, thought: boolean) {
    const { pen } = this;
    const unit = 1 / this.camera!.scale;
    pen.font = `${thought ? 'italic ' : ''}500 ${15 * unit}px 'Chakra Petch', system-ui, sans-serif`;
    pen.textAlign = 'left';
    const lines = [''];
    for (const word of text.split(' ')) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (lines.at(-1) && pen.measureText(longer).width > 200 * unit) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    const wide = Math.max(...lines.map((line) => pen.measureText(line).width)) + 22 * unit;
    const high = (lines.length * 18 + 13) * unit;
    const left = Math.max(frame.left + 6 * unit, Math.min(frame.right - wide - 6 * unit, x - wide / 2));
    let top = Math.max(frame.top + 6 * unit, y - high - 11 * unit);
    for (let n = 0; n < 6; n++) {
      const hit = this.bubbles.find(([l, t, w, h]) => left < l + w && left + wide > l && top < t + h && top + high > t);
      if (!hit) break;
      top = hit[1] - high - 5 * unit;
    }
    // No room: better said only in the list below than on top of somebody else.
    if (top < frame.top || this.bubbles.some(([l, t, w, h]) => left < l + w && left + wide > l && top < t + h && top + high > t)) return;
    this.bubbles.push([left, top, wide, high]);
    pen.lineWidth = 2 * unit;
    if (thought) {
      pen.fillStyle = '#dff3fb';
      for (const [d, r] of [[3, 2.6], [9, 4.2]] as const) {
        pen.beginPath();
        pen.arc(x + d * 0.3 * unit, y - (2 + d * 0.75) * unit, r * unit, 0, 7);
        pen.fill();
      }
      this.box(left, top, wide, high, 17 * unit, 'rgba(223,243,251,.95)');
    } else {
      pen.fillStyle = '#fff';
      pen.beginPath();
      pen.moveTo(x - 6 * unit, top + high - unit);
      pen.lineTo(x + 7 * unit, top + high - unit);
      pen.lineTo(x, top + high + 9 * unit);
      pen.fill();
      this.box(left, top, wide, high, 10 * unit, '#fff', edge);
    }
    pen.fillStyle = '#04141a';
    lines.forEach((line, i) => pen.fillText(line, left + 11 * unit, top + (20 + i * 18) * unit));
  }

  /** Where the bot is that the owner is talking to, whenever that changes. */
  private tellWhere() {
    if (typeof this.view !== 'object' || !('bot' in this.view)) return void (this.where = '');
    const one = this.crew[this.view.bot]!;
    const room = rooms.find(([, from, to, floor]) => floor === one.floor && one.x >= from && one.x < to)?.[0] ?? 'The lift';
    const doing = !one.steps.length ? (this.states[one.i]?.job ?? '') : one.paper ? 'Taking a question to Ziva' : one.cup ? 'Having a coffee' : one.seat ? 'In the meeting' : one.charging ? 'Charging' : 'Out of the chair for a moment';
    const now = `${one.i}|${room}|${doing}`;
    if (now === this.where) return;
    this.where = now;
    this.events.moved(one.i, `${room}, ${['ground floor', 'first floor', 'top floor'][one.floor]}`, doing);
  }
}
const TWICE = Math.PI * 2;
