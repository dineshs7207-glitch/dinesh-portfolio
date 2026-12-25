import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { OllamaProvider } from '../src/ai/ollama.provider';
import { AppConfig } from '../src/config';

describe('the model on our own server', () => {
  it('reads its instructions first, streams its words, and knows which project is open', async () => {
    const asked: { messages: { role: string; content: string }[]; options: Record<string, number> }[] = [];
    const server = createServer((req, res) => {
      if (req.url === '/api/ps') return res.end('{"models":[]}');
      let body = '';
      req.on('data', (chunk) => (body += chunk)).on('end', () => {
        asked.push(JSON.parse(body));
        res.write('{"message":{"content":"That one "}}\n{"message":{"con');
        setTimeout(() => res.end('tent":"was fun."}}\n{"done":true}\n'), 20);
      });
    }).listen(0);
    const config = Object.assign(new AppConfig(), { aiEnabled: false, ollama: { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, model: 'm', threads: 2 } });
    const provider = new OllamaProvider(config);
    provider.onApplicationBootstrap();
    for (let i = 0; i < 40 && !provider.enabled; i++) await new Promise((done) => setTimeout(done, 25));
    expect(provider.enabled).toBe(true);

    let text = '';
    for await (const words of provider.stream([{ role: 'user', content: 'How was it?' }], new AbortController().signal, { viewing: 'vialto', spoken: true, heard: [] })) text += words;
    expect(text).toBe('That one was fun.');
    expect(asked[1].messages[0]).toEqual(asked[0].messages[0]); // unchanged, or it would have to read it all again
    expect(asked[1].messages[1].content).toMatch(/Vialto.*How was it\?/);
    expect(asked[1].options.num_thread).toBe(2);
    provider.onApplicationShutdown();
    server.close();
  });
});
