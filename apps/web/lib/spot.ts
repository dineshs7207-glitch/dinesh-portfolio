/** How often the weather is asked for. */
export const WEATHER = 15 * 60_000;
/** Where this device is, if its owner lets the browser tell. It goes to our own server, and is not kept. */
export const spot = () => new Promise<string>((resolve) => {
  if (!navigator.geolocation) return resolve('');
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve(`?lat=${coords.latitude.toFixed(1)}&lon=${coords.longitude.toFixed(1)}`), () => resolve(''), { timeout: 20_000, maximumAge: WEATHER });
});
