import { lookup } from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';

/**
 * The only way out for the browsers. A page can ask for any address, also for ones inside the server's own networks,
 * so every name is looked up here, and only public addresses are connected to: the very address that was checked.
 */
const closed = new net.BlockList();
for (const [address, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) closed.addSubnet(address, bits, 'ipv4');
// These carry an IPv4 address inside, which could be a private one.
for (const [address, bits] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16]]) closed.addSubnet(address, bits, 'ipv6');
const open = new net.BlockList();
open.addSubnet('2000::', 3, 'ipv6');

export function isPublic(address) {
  if (net.isIPv4(address)) return !closed.check(address, 'ipv4');
  return net.isIPv6(address) && open.check(address, 'ipv6') && !closed.check(address, 'ipv6');
}

/** `allowed`: places like "localhost:4100", for the tests only. */
export function startGate(allowed = []) {
  const find = async (host, port) => {
    const name = host.replace(/^\[|\]$/g, '');
    if (allowed.includes(`${name}:${port}`)) return '127.0.0.1';
    if (port !== 80 && port !== 443) throw new Error('That port is closed.');
    const right = (await lookup(name, { all: true })).find(({ address }) => isPublic(address));
    if (!right) throw new Error('That address is not public.');
    return right.address;
  };
  const server = http.createServer(async (request, response) => {
    const refuse = (status) => response.headersSent ? response.destroy() : response.writeHead(status).end();
    try {
      const url = new URL(request.url);
      if (url.protocol !== 'http:') return refuse(400);
      const port = Number(url.port) || 80;
      const headers = { ...request.headers };
      delete headers['proxy-connection'];
      delete headers['proxy-authorization'];
      const out = http.request({ host: await find(url.hostname, port), port, method: request.method, path: url.pathname + url.search, headers }, (answer) => {
        response.writeHead(answer.statusCode, answer.headers);
        answer.pipe(response);
      });
      out.on('error', () => refuse(502));
      response.on('close', () => out.destroy());
      request.pipe(out);
    } catch {
      refuse(403);
    }
  });
  server.on('connect', async (request, socket, head) => {
    socket.on('error', () => socket.destroy());
    try {
      const { hostname, port } = new URL(`http://${request.url}`);
      const goal = Number(port) || 80; // the parser drops the port 80, because it is the usual one
      const out = net.connect({ host: await find(hostname, goal), port: goal }, () => {
        socket.write('HTTP/1.1 200 OK\r\n\r\n');
        if (head.length) out.write(head);
        out.pipe(socket).pipe(out);
      });
      out.on('error', () => socket.destroy());
      socket.on('close', () => out.destroy());
    } catch {
      socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    }
  });
  server.on('clientError', (_, socket) => socket.destroy());
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ port: server.address().port, close: () => server.close() })));
}
