/** The script the owner puts in their own Google account. It answers only to somebody with the key, and it can only see when the calendar is busy and add a meeting. */
export const scriptFor = (key: string, site: string, owner: string) => `// Takes the meetings that visitors book on ${site} and puts them in your calendar.
// The key below is a secret. Don't share this script.
const KEY = ${JSON.stringify(key)};

function doPost(e) {
  let answer;
  try {
    const ask = JSON.parse(e.postData.contents);
    if (ask.key !== KEY) answer = { error: 'key' };
    else if (ask.what === 'book') answer = book(ask);
    else answer = { busy: busy(ask.from, ask.to) };
  } catch (error) {
    answer = { error: String((error && error.message) || error) };
  }
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput('This works. Copy the address of this page into your admin.');
}

function busy(from, to) {
  const answer = Calendar.Freebusy.query({ timeMin: from, timeMax: to, items: [{ id: 'primary' }] });
  const calendar = Object.values(answer.calendars)[0];
  if (calendar.errors && calendar.errors.length) throw new Error('The calendar could not be read.');
  return (calendar.busy || []).map((one) => [one.start, one.end]);
}

function book(ask) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let event;
  try {
    // The same booking sent twice is still one booking.
    try { event = Calendar.Events.get('primary', ask.id); } catch (none) { event = null; }
    if (event) return { booked: true, meet: event.hangoutLink || '' };
    if (busy(ask.start, ask.end).length) return { taken: true };
    event = Calendar.Events.insert({
      id: ask.id,
      summary: ask.name + ' and ' + ${JSON.stringify(owner)},
      description: ask.note,
      start: { dateTime: ask.start },
      end: { dateTime: ask.end },
      attendees: [{ email: ask.email, displayName: ask.name }],
      conferenceData: { createRequest: { requestId: ask.id, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    }, 'primary', { conferenceDataVersion: 1, sendUpdates: 'all' });
  } finally {
    lock.releaseLock();
  }
  try {
    // Google tells the visitor, but not the owner of the calendar.
    const mine = Calendar.Calendars.get('primary');
    const when = Utilities.formatDate(new Date(ask.start), mine.timeZone, "EEEE, MMMM d 'at' h:mm a");
    MailApp.sendEmail(mine.id, 'New meeting: ' + ask.name + ', ' + when, ask.name + ' (' + ask.email + ') booked a meeting on ${site} for ' + when + '.\\n\\n' + (ask.note || 'No note.') + '\\n\\nIt is in your calendar: ' + event.htmlLink);
  } catch (error) {
    console.warn(error);
  }
  return { booked: true, meet: event.hangoutLink || '' };
}
`;
