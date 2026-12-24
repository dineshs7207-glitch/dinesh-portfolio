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
    const words = [`Turn ${messages.filter((m) => m.role === 'user').length}. `, 'I build ', 'finance platforms.'];
    for (const content of words) {
      res.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', choices: [{ index: 0, delta: { content } }] })}\n\n`);
      await new Promise((r) => setTimeout(r, slow ? 1500 : 60));
    }
    res.end('data: [DONE]\n\n');
  });
}).listen(4100);
