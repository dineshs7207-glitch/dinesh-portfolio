const builders: (() => void)[] = [];

/** Works something out from the facts: once now, and again each time the owner edits them. */
export function derive(build: () => void) {
  build();
  builders.push(build);
}

/** In the order they were written, so that what depends on something else comes after it. */
export const deriveAgain = () => builders.forEach((build) => build());

/** Puts new entries in a list or record that others already hold on to. */
export function refill<T>(target: T[], items: T[]): void;
export function refill<T>(target: Record<string, T>, items: Record<string, T>): void;
export function refill(target: Record<string, unknown> | unknown[], items: Record<string, unknown> | unknown[]) {
  if (Array.isArray(target)) target.length = 0;
  else for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, items);
}
