import { createServer } from 'node:net';

/** A mail server that keeps what it gets. The only password it takes is `abcdefghijklmnop`. */
export function fakeMail(port, mails = []) {
  const server = createServer((socket) => {
    const say = (line) => socket.write(`${line}\r\n`);
    let mail;
    let rest = '';
    socket.on('error', () => undefined);
    socket.on('data', (data) => {
      rest += data;
      for (let end = rest.indexOf('\r\n'); end >= 0; end = rest.indexOf('\r\n')) {
        const line = rest.slice(0, end);
        rest = rest.slice(end + 2);
        if (mail !== undefined) {
          if (line !== '.') mail += `${line}\n`;
          else {
            mails.push(mail);
            mail = undefined;
            say('250 ok');
          }
        } else if (/^EHLO/.test(line)) say('250-fake\r\n250 AUTH PLAIN');
        else if (/^AUTH PLAIN /.test(line)) say(Buffer.from(line.slice(11), 'base64').toString().endsWith('\0abcdefghijklmnop') ? '235 ok' : '535 no');
        else if (line === 'DATA') {
          mail = '';
          say('354 go on');
        } else if (line === 'QUIT') {
          say('221 bye');
          socket.end();
        } else say('250 ok');
      }
    });
    say('220 fake');
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
