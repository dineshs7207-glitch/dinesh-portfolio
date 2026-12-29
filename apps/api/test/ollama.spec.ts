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

  it('comes back by itself when a broken-off answer has locked it up', async () => {
    let stuck = false;
    let loaded = false;
    let freed = false;
    let answering = false;
    const server = createServer((req, res) => {
      if (req.url === '/api/ps') return res.end(JSON.stringify({ models: loaded ? [{ name: 'm' }] : [] }));
      let body = '';
      req.on('data', (chunk) => (body += chunk)).on('end', () => {
        const { stream } = JSON.parse(body) as { stream?: boolean };
        if (req.url === '/api/generate') {
          stuck = loaded = answering = false;
          freed = true;
          return res.end('{"done":true}');
        }
        stuck ||= answering;
        if (stuck) return;
        loaded = true;
        if (!stream) return res.end('{"message":{"content":"Hi"},"done":true}');
        res.write('{"message":{"content":"Well, "}}\n');
        answering = true;
        setTimeout(() => {
          if (stuck) return;
          answering = false;
          res.end('{"message":{"content":"yes."}}\n{"done":true}\n');
        }, 60);
      });
    }).listen(0);
    const config = Object.assign(new AppConfig(), { aiEnabled: false, ollama: { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, model: 'm', threads: 2 } });
    const provider = new OllamaProvider(config);
    provider.onApplicationBootstrap();
    const until = async (ok: () => boolean) => {
      for (let i = 0; i < 900 && !ok(); i++) await new Promise((done) => setTimeout(done, 25));
      expect(ok()).toBe(true);
    };
    const ask = () => provider.stream([{ role: 'user', content: 'Is it hard?' }], new AbortController().signal, { viewing: '', spoken: true, heard: [] });
    try {
      await until(() => provider.enabled);
      for await (const _ of ask()) break; // the visitor jumps in,
      await expect(ask().next()).rejects.toThrow('too busy'); // and asks something before the model is done
      expect(stuck).toBe(true);
      await until(() => freed && provider.enabled);
      let text = '';
      for await (const words of ask()) text += words;
      expect(text).toBe('Well, yes.');
    } finally {
      provider.onApplicationShutdown();
      server.closeAllConnections();
      server.close();
    }
  }, 45_000);

  it('lets the model finish on its own when the visitor stops listening', async () => {
    let brokenOff = 0;
    let finished = 0;
    const server = createServer((req, res) => {
      if (req.url === '/api/ps') return res.end('{"models":[]}');
      req.resume().on('end', () => {
        res.write('{"message":{"content":"Well, "}}\n');
        setTimeout(() => res.end('{"message":{"content":"yes."}}\n{"done":true}\n'), 100);
        res.on('close', () => (res.writableEnded ? finished++ : brokenOff++));
      });
    }).listen(0);
    const provider = new OllamaProvider(Object.assign(new AppConfig(), { aiEnabled: false, ollama: { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, model: 'm', threads: 2 } }));
    const asked = { viewing: '', spoken: true, heard: [] };
    try {
      for await (const _ of provider.stream([{ role: 'user', content: 'Is it hard?' }], new AbortController().signal, asked)) break;
      const interrupted = new AbortController();
      await new Promise((done) => setTimeout(done, 200));
      await expect((async () => {
        for await (const _ of provider.stream([{ role: 'user', content: 'Is it?' }], interrupted.signal, asked)) interrupted.abort(new Error('he is talked over'));
      })()).rejects.toThrow('talked over');
      await new Promise((done) => setTimeout(done, 200));
      expect([finished, brokenOff]).toEqual([2, 0]);
    } finally {
      provider.onApplicationShutdown();
      server.closeAllConnections();
      server.close();
    }
  });
});
