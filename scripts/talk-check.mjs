/**
 * Asks a model on Ollama what recruiters ask, with his real instructions, and times it together with the voice.
 * Build packages/profile first. OLLAMA_URL and VOICE_URL say where they run: node scripts/talk-check.mjs gemma4:e2b@3 llama3.2:3b@2 (@ sets the threads)
 */
import { createRequire } from 'node:module';
const { talkPrompt, fitToSay, sentencesIn, MOST_SENTENCES } = createRequire(import.meta.url)('../packages/profile');
const OLLAMA = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const VOICE = process.env.VOICE_URL;
const talks = [
  ['Hey, how is it going today?', 'So what are you working on these days?', 'Nice, what was the hardest part of that?', 'And what did it change for them?'],
  ['Did you ever work at Google?', 'What do you do for fun?', 'Do you know Java?', 'Who won the cricket match yesterday?', 'Why should we hire you?'],
  ['How many years have you used React?', 'Tell me about the café website', 'Where did you study?', 'What would your team say about you?'],
];
const seconds = (since) => `${((Date.now() - since) / 1000).toFixed(1)}s`;
const speak = async (text) => {
  const response = await fetch(`${VOICE}/tts`, { method: 'POST', body: new URLSearchParams({ text }) });
  return (await response.arrayBuffer()).byteLength / 48_000; // seconds of sound
};

if (VOICE) for (let i = 0; i < 100; i++) if (await fetch(`${VOICE}/health`).then((r) => r.ok, () => false)) break; else await new Promise((r) => setTimeout(r, 3000));
for (const choice of process.argv.slice(2)) {
  const [model, threads] = choice.split('@');
  console.log(`MODEL ${choice}`, (await (await fetch(`${OLLAMA}/api/pull`, { method: 'POST', body: JSON.stringify({ model, stream: false }) })).text()).slice(0, 80));
  for (const questions of talks) {
    const messages = [{ role: 'system', content: talkPrompt }];
    for (const content of questions) {
      messages.push({ role: 'user', content });
      const asked = Date.now();
      const response = await fetch(`${OLLAMA}/api/chat`, {
        method: 'POST',
        body: JSON.stringify({ model, messages, stream: true, think: false, keep_alive: '5m', options: { num_ctx: 4096, num_predict: 110, temperature: 0.6, repeat_penalty: 1.1, num_thread: Number(threads) || undefined } }),
      });
      const said = [];
      const dropped = [];
      const sounds = [];
      let queue = Promise.resolve();
      let heard = '';
      let pending = '';
      let buffer = '';
      let end = {};
      const say = (sentence) => {
        const line = fitToSay(sentence, content);
        if (!line) return void (sentence.trim() && dropped.push(sentence));
        said.push(line);
        if (VOICE) queue = queue.then(async () => (sounds.push(await speak(line)), (heard ||= seconds(asked))));
      };
      const decoder = new TextDecoder();
      const enough = () => (said.join(' ').match(/[.!?](\s|$)/g)?.length ?? 0) >= MOST_SENTENCES;
      for await (const chunk of response.body) {
        if (enough()) break;
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line);
          if (event.done) end = event;
          pending += event.message?.content ?? '';
          const { whole, rest } = sentencesIn(pending, !said.length);
          pending = rest;
          whole.forEach(say);
        }
      }
      if (!enough()) say(pending);
      const written = seconds(asked);
      await queue;
      messages.push({ role: 'assistant', content: said.join(' ') });
      console.log(`Q ${content} | read ${end.prompt_eval_count} in ${((end.prompt_eval_duration ?? 0) / 1e9).toFixed(1)}s, ${(end.eval_count / (end.eval_duration / 1e9)).toFixed(0)} tok/s | first heard ${heard} | written ${written} | all sound ready ${seconds(asked)} for ${sounds.reduce((a, b) => a + b, 0).toFixed(1)}s of speech | A: ${said.join(' ')}${dropped.length ? ` | DROPPED: ${dropped.join(' / ')}` : ''}`);
    }
  }
  await (await fetch(`${OLLAMA}/api/generate`, { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) })).text();
}
console.log('TALK CHECK finished');
