import type { Entry, Shape } from './files';
import { shapesOf, unzipped } from './files';
import { farOf } from './kinds';

/** The free models. From far they are all here from the start, the finer ones are fetched when somebody comes close. */
export class Models {
  private readonly here: Record<string, Shape>;
  private readonly asked = new Set<string>();
  private readonly line: string[] = [];
  private busy = 0;
  constructor(far: Record<string, Shape>, private readonly index: Record<string, Entry>, private readonly signal: AbortSignal, private readonly came: () => void) {
    this.here = { ...far };
  }
  has(name: string) {
    return `${name}.f` in this.here;
  }
  /** 3 from close, 2 from the other side of the street, 1 from far. What is not here yet is shown a little coarser. */
  name(name: string, level: number) {
    for (const wanted of level > 2 ? [name, `${name}.m`] : level > 1 ? [`${name}.m`] : []) {
      if (this.here[wanted]) return wanted;
      if (this.index[wanted] && !this.asked.has(wanted)) { this.asked.add(wanted); this.line.push(wanted); this.next(); }
    }
    return farOf(name);
  }
  /** Fetches this one before all others. */
  first(name: string) {
    if (this.here[name] || !this.index[name]) return;
    const at = this.line.indexOf(name);
    if (at < 0 && this.asked.has(name)) return;
    if (at >= 0) this.line.splice(at, 1);
    this.asked.add(name);
    this.line.push(name);
    this.next();
  }
  shape(name: string) {
    return this.here[name];
  }
  private next() {
    // Whatever was asked for last is most likely what one is looking at now.
    while (this.busy < 5 && this.line.length) {
      const name = this.line.pop()!;
      this.busy++;
      unzipped(`near/${name}`, this.signal).then((bin) => { this.here[name] = shapesOf(bin, { [name]: this.index[name] }, true)[name]; this.came(); }, () => setTimeout(() => this.asked.delete(name), 9000)).finally(() => { this.busy--; if (!this.signal.aborted) this.next(); });
    }
  }
  dispose() {
    Object.values(this.here).forEach((shape) => shape.geometry.dispose());
  }
}
