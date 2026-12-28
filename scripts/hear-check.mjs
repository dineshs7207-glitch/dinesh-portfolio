/** Lets the voice service say things and then listen to itself, and times it: VOICE_URL=... node scripts/hear-check.mjs */
const VOICE = process.env.VOICE_URL ?? 'http://localhost:8000';
for (let i = 0; i < 200; i++) if (await fetch(`${VOICE}/hear`).then((r) => r.ok, () => false)) break; else await new Promise((r) => setTimeout(r, 2000));
for (const text of ['Open the café project.', 'Now open Balam.', 'Show me Vialto.', 'Go to the next section.', 'What was hard about this project?', 'Stop.']) {
  const wav = Buffer.from(await (await fetch(`${VOICE}/tts`, { method: 'POST', body: new URLSearchParams({ text }) })).arrayBuffer());
  const from = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length - (wav.length % 2)));
  const sound = Int16Array.from({ length: Math.floor(from.length / 1.5) }, (_, i) => from[Math.floor(i * 1.5)]); // 24 kHz to 16 kHz
  const asked = Date.now();
  const { text: heard } = await (await fetch(`${VOICE}/hear`, { method: 'POST', body: sound })).json();
  console.log(`HEARD ${text} | ${heard} | ${Date.now() - asked} ms for ${(sound.length / 16000).toFixed(1)} s`);
}
