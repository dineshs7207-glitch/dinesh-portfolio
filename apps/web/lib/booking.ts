/** The address that shows a Google Calendar booking page inside this site. Google allows it only with `gv=true`, and other booking pages may not allow it at all, so those open in a new tab. */
export function bookingFrame(link = ''): string | undefined {
  let address: URL;
  try {
    address = new URL(link);
  } catch {
    return;
  }
  const google = address.hostname === 'calendar.app.google' || (address.hostname === 'calendar.google.com' && address.pathname.includes('/appointments/'));
  if (address.protocol !== 'https:' || !google) return;
  address.searchParams.set('gv', 'true');
  return address.href;
}
