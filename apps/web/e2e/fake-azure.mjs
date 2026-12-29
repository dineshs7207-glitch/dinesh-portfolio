// Speaks the Azure OpenAI streaming protocol, so tests cover the real client code without a key or a bill.
import { createServer } from 'node:http';
import { fakeMail } from './fake-mail.mjs';

createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
    // The weather, in the form Open-Meteo gives it: rain, in the middle of a day.
    if (req.url.startsWith('/weather')) {
      const today = new Date().setHours(0, 0, 0, 0) / 1000;
      return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ current: { weather_code: 63, cloud_cover: 90, temperature_2m: 11.4 }, daily: { sunrise: [today + 60], sunset: [today + 86_300] } }));
    }
    // A small web for the browsers: a search, and a restaurant with a menu.
    const page = { '/find': '<title>Results</title><h3><a href="/paradise">Paradise Biryani House</a></h3><h3><a href="/bawarchi">Bawarchi Indian Grill</a></h3>', '/paradise': '<title>Paradise</title><h1>Paradise Biryani House</h1><a href="/menu">Our menu</a> <button onclick="document.title=\'Booked\'">Book a table</button>', '/menu': '<title>Menu</title><h1>Menu</h1><p>Chicken biryani</p><p>14 dollars</p>' }[req.url.split('?')[0]];
    if (page) return res.writeHead(200, { 'content-type': 'text/html' }).end(`<body style="font:32px sans-serif;background:#ff0">${page}`);
    // His channel on YouTube, as its public feed: seven long videos and three shorts.
    if (req.url.startsWith('/feeds/videos.xml')) {
      const short = req.url.includes('UUSH');
      const entries = Array.from({ length: short ? 3 : 7 }, (_, i) => `<entry><yt:videoId>${short ? 'short' : 'video'}00000${i + 1}</yt:videoId><title>${short ? 'Short' : 'Video'} ${i + 1} &amp; more</title><published>2026-12-${short ? 11 : 20 - i}T10:0${i}:00+00:00</published><media:group><media:community><media:statistics views="${1200 + i}"/></media:community></media:group></entry>`);
      return res.writeHead(200, { 'content-type': 'text/xml' }).end(`<feed><title>Videos</title>${entries.join('')}</feed>`);
    }
    // The owner's booking script: nothing else in the calendar, and one name for which somebody was faster.
    if (req.url === '/macros/s/test/exec') {
      const { what, name } = JSON.parse(body);
      if (what === 'book') await new Promise((r) => setTimeout(r, 300));
      return res.end(JSON.stringify(what !== 'book' ? { busy: [] } : name === 'Too Late' ? { taken: true } : { booked: true, meet: 'https://meet.google.com/abc-defg-hij' }));
    }
    if (req.method !== 'POST') return res.end('ok');
    const valid = req.url.startsWith('/openai/deployments/test-model/chat/completions') && req.headers['api-key'] === 'test-key';
    if (!valid) return res.writeHead(404).end();
    const { messages } = JSON.parse(body);
    const slow = messages.at(-1).content.includes('slowly');
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const question = messages.at(-1).content;
    // The request that chooses a filmed answer: here a question names the answer it wants, as in "film:team".
    const choosing = messages[0].content.includes('reply with only the name');
    const ziva = messages[0].content.startsWith('You are Ziva');
    const bot = messages[0].content.startsWith('You are Venus');
    const meeting = messages[0].content.startsWith('You write what is said');
    const scout = messages[0].content.includes('who looks things up');
    const words = meeting ? ['Mars: The site is quick, ', 'boss.\nVenus: And I look good on it.\nZiva: Then we ', 'show it to more people.'] : scout ? ['I found Paradise Biryani House ', 'and Bawarchi Indian Grill.'] : bot ? ['Of course I look good. ', 'Next question'] : ziva && question.includes('14 dollars') ? ['[happy] Yes, they do. ', 'The chicken biryani is 14 dollars.'] : ziva ? ['[laughing] Haha! ', 'Light attracts ', 'bugs.'] : choosing ? [question.match(/film:([\w-]+)/)?.[1] ?? 'none'] : [`Turn ${messages.filter((m) => m.role === 'user').length}. `, 'I build ', 'finance platforms.'];
    for (const content of words) {
      res.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', choices: [{ index: 0, delta: { content } }] })}\n\n`);
      await new Promise((r) => setTimeout(r, slow && !choosing ? 1500 : 60));
    }
    res.end('data: [DONE]\n\n');
  });
}).listen(4100);

await fakeMail(4125);
