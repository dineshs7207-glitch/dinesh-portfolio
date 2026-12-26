// Speaks the Azure OpenAI streaming protocol, so tests cover the real client code without a key or a bill.
import { createServer } from 'node:http';

createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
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
    const words = ziva ? ['[laughing] Haha! ', 'Light attracts ', 'bugs.'] : choosing ? [question.match(/film:([\w-]+)/)?.[1] ?? 'none'] : [`Turn ${messages.filter((m) => m.role === 'user').length}. `, 'I build ', 'finance platforms.'];
    for (const content of words) {
      res.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', choices: [{ index: 0, delta: { content } }] })}\n\n`);
      await new Promise((r) => setTimeout(r, slow && !choosing ? 1500 : 60));
    }
    res.end('data: [DONE]\n\n');
  });
}).listen(4100);
