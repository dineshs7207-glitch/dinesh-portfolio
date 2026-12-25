import { calm } from './calm';

/** Changes what is on the screen by melting one picture into the next. Without motion, or in an older browser, at once. */
export async function softly(change: () => void | Promise<unknown>): Promise<void> {
  if (!document.startViewTransition || calm() || document.hidden) return void (await change());
  const melting = document.startViewTransition(async () => {
    await change();
    await new Promise((resolve) => setTimeout(resolve, 40)); // until the page has drawn it
  });
  // A newer change takes over from one that is still melting.
  melting.ready.catch(() => undefined);
  melting.finished.catch(() => undefined);
  await melting.updateCallbackDone;
}
