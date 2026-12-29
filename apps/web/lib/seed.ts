/** What a visit to the home page is mixed with, so that each one shows something else. The tests keep the order. */
export const newSeed = () => (process.env.KEEP_ORDER ? 0 : 1 + Math.floor(Math.random() * 2 ** 30));
