/**
 * Asks a model on Ollama what recruiters ask, with his real instructions, and times it together with the voice.
 * Build packages/profile first. OLLAMA_URL and VOICE_URL say where they run: node scripts/talk-check.mjs gemma4:e2b@3 llama3.2:3b@2 (@ sets the threads)
 */
import { createRequire } from 'node:module';
const { mend, notesToSelf, settledAnswer, asksTooMuch, saidBefore, pardon, LOST, DOOR, NAMED_DOOR, throughDoor, talkPrompt, fitToSay, sentencesIn, MOST_SENTENCES } = createRequire(import.meta.url)('../packages/profile');
const OLLAMA = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const VOICE = process.env.VOICE_URL;
/** Each talk: the project that is open, then what the visitor says, mistakes of the speech recognition included. */
const talks = [
  ['', 'Hey, how is it going today?', 'So what are you working on these days?', 'What do you do for fun?', 'Why should we hire you?'],
  ['betwen-us', 'What was hard about this one?', 'What did you build it with?', 'Did the owners like it?'],
  ['balam', 'who is this ap for', 'how did you bild the timer', 'Can I use it without an account?'],
  ['vialto', 'So how does it actually work?', 'What if the AI makes a mistake?', 'what was your part in it'],
  ['betterment', 'How did you make the look ups faster?', 'Can you explain that in simple words?'],
  ['', 'Do you know Java?', 'Which project are you proudest of and why?', 'What would your team say about you?', 'what sertificates do you have'],
  ['', 'table seven green running', 'purple monkey seven dish', 'that is really cool', 'I run a small bakery', 'is it raining there', 'floor window eating sixteen paper'],
  ['', 'open the kitchen', 'what about scaling', 'my name is Ramesh', 'clouds he would running fast tree', 'sounds good to me', 'tell me something interesting'],
  ['vialto', 'explain the retry thing', 'and after that', 'cheese laptop is when banana goes', 'who checks it at the end'],
  ['', 'can you get me to that page where you list what you know', 'i would love to see the thing you made for people who exercise', 'open the kitchen', 'let me look at the one for hospitals', 'show me something cool', 'move to where i can find your mail'],
  ['vialto', 'switch to that restaurant thing', 'ok now the app for sales people', 'show me the part you are proud of', 'open the bathroom', 'i want to go to the place with your degrees'],
  ['', 'so the thing you did for like the, um, tax people', 'which one it is most hard', 'you know the cloud or no', 'and money, like how many customer', 'umm and the other one'],
  ['betwen-us', 'this for real shop or', 'how many days it', 'why the red', 'phone also it works'],
  ['', 'what you are good', 'can you like, the python and all', 'team how big was the', 'pizza sky talking under blue door'],
  ['', 'Hi, I am Priya, I hire for a bank.', 'Tell me about your payments work', 'Tell me about your payments work', 'What is your shoe size?', 'Do you have a dog?', 'blue the for carrot when'],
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
  for (const [open, ...questions] of talks) {
    const messages = [{ role: 'system', content: talkPrompt }];
    for (const words of questions) {
      const content = mend(words);
      const before = messages.filter(({ role }) => role === 'assistant').map((m) => m.content);
      const settled = settledAnswer(words, { viewing: open, spoken: true, said: before });
      if (settled) {
        messages.push({ role: 'user', content }, { role: 'assistant', content: settled });
        console.log(`Q ${open} ${words} | prepared | A: ${settled}`);
        continue;
      }
      messages.push({ role: 'user', content: `${notesToSelf(content, before, open)} ${content}` });
      const asked = Date.now();
      const response = await fetch(`${OLLAMA}/api/chat`, {
        method: 'POST',
        body: JSON.stringify({ model, messages, stream: true, think: false, keep_alive: -1, options: { num_ctx: 4096, num_predict: 110, temperature: 0.5, repeat_penalty: 1.1, num_thread: Number(threads) || undefined } }),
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
        if (!line || saidBefore(line, [...before, ...said]) || asksTooMuch(line, before, said.join(' '))) return void (sentence.trim() && dropped.push(sentence));
        said.push(line);
        if (VOICE) queue = queue.then(async () => (sounds.push(await speak(line)), (heard ||= seconds(asked))));
      };
      const decoder = new TextDecoder();
      const enough = () => (said.join(' ').match(/[.!?](\s|$)/g)?.length ?? 0) >= MOST_SENTENCES;
      for await (const chunk of response.body) {
        if (enough()) continue; // breaking it off can lock Ollama up
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line);
          if (event.done) end = event;
          pending += event.message?.content ?? '';
          if (NAMED_DOOR.test(pending)) heard ||= seconds(asked);
          if (!said.length && (LOST.test(pending) || DOOR.test(pending))) continue;
          const { whole, rest } = sentencesIn(pending, !said.length);
          pending = rest;
          whole.forEach(say);
        }
      }
      if (!said.length && LOST.test(pending)) said.push(`${pardon(before)} (AGAIN)`);
      else if (!said.length && DOOR.test(pending)) said.push(`${throughDoor(pending, before, true)} (${pending.trim()})`);
      else if (!enough()) say(pending);
      const written = seconds(asked);
      await queue;
      messages.push({ role: 'assistant', content: said.join(' ') });
      console.log(`Q ${open} ${words} | read ${end.prompt_eval_count} in ${((end.prompt_eval_duration ?? 0) / 1e9).toFixed(1)}s, ${(end.eval_count / (end.eval_duration / 1e9)).toFixed(0)} tok/s | first heard ${heard} | written ${written} | all sound ready ${seconds(asked)} for ${sounds.reduce((a, b) => a + b, 0).toFixed(1)}s of speech | A: ${said.join(' ')}${dropped.length ? ` | DROPPED: ${dropped.join(' / ')}` : ''}`);
    }
  }
  await (await fetch(`${OLLAMA}/api/generate`, { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) })).text();
}
console.log('TALK CHECK finished');
