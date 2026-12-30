/**
 * The plan of the world. It has no edge: whoever leaves it on one side comes in on the other, so every place is known only
 * up to a whole turn (`WX`, `WY`). New York lies in the middle, eighteen blocks wide, with two cities on either side.
 */
export const PT = 13;
export const NX = 66;
export const NY = 48;
export const X0 = -422.5;
export const Y0 = -136.5;
export const WX = NX * PT;
export const WY = NY * PT;
export const mod = (a: number, n: number) => ((a % n) + n) % n;
