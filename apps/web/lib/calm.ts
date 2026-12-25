/** The visitor has asked their device for less motion. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
