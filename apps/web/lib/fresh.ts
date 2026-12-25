const bags = new Map<string, number[]>();

/**
 * One of a list, never the same one again until every one has been used, and never twice in a row.
 * It remembers for as long as the page is open, so half an hour of looking around keeps bringing new things.
 */
export function fresh<T>(name: string, list: readonly T[]): T {
  let bag = bags.get(name) ?? [];
  const last = bag[0];
  if (bag.length <= 1) {
    const order = list.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.length > 1 && order.at(-1) === last) order.unshift(order.pop()!);
    bag = [-1, ...order];
  }
  const next = bag.pop()!;
  bag[0] = next;
  bags.set(name, bag);
  return list[next];
}

/** The next of a list, in its order, and round again at the end. */
const turns = new Map<string, number>();
export function inTurn<T>(name: string, list: readonly T[]): T {
  const at = turns.get(name) ?? 0;
  turns.set(name, at + 1);
  return list[at % list.length];
}
