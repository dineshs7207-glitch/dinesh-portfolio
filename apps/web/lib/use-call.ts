'use client';
import { againGreetings, answerIdOf, callGreeting, interruption, wentOnAfter, moodOf, partsOf, patience, respect, stopsNow, thinking, thinkingFor, type Thinking } from '@portfolio/profile';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Line } from './conversation-api';
import { ANTICS, face, PAUSED } from './face';
import { fresh, inTurn } from './fresh';
import { player } from './player';
import { brake, isGliding } from './scroller';
import { voiceOf } from './voice';
import { BLOCKED, changeEars, closeMic, createRecognition, hearingWent, hearsItself, joined, NO_SPEECH, openMic, prepareToListen, settled, startHearing, transcript, type Recognition } from './recognition';

export type CallStatus = 'idle' | 'calling' | 'listening' | 'thinking' | 'speaking' | 'paused' | 'ended';

export interface Caption {
  who: 'you' | 'dinesh';
  text: string;
}

/** Called as an answer begins and once it has been said, so that the page can follow the conversation. */
type Guide = (answer: string, question: string, moment: 'begins' | 'said', about?: string) => void;
type Ask = (question: string, onAnswer: (answer: string, finished: boolean, line?: Line) => void, spoken: boolean) => Promise<void>;

/** An answer he is still thinking up. He says each line while the next ones are on their way. */
class Thought {
  readonly lines: Line[] = [];
  /** Fetched as soon as he has thought of the line, so that there is no gap before it. */
  private readonly sounds: Promise<Blob | undefined>[] = [];
  private finished = false;
  private wake: () => void = () => undefined;
  private news = new Promise<void>((resolve) => (this.wake = resolve));
  private tell() {
    this.wake();
    this.news = new Promise((resolve) => (this.wake = resolve));
  }
  add(line: Line) {
    this.lines.push(line);
    this.sounds.push(fetch(line.sound).then((response) => (response.ok ? response.blob() : undefined)).catch(() => undefined));
    this.tell();
  }
  end = () => {
    this.finished = true;
    this.tell();
  };
  /** The line after `index`, once there is one. */
  async at(index: number): Promise<Line | undefined> {
    while (!this.lines[index] && !this.finished) await this.news;
    return this.lines[index];
  }
  sound = (index: number) => this.sounds[index];
  get text() {
    return this.lines.map(({ text }) => text).join(' ');
  }
}

/** "Umm, let me think": in his voice, and fetched when the call begins, so that they are there the moment he needs one. */
class Fillers {
  private readonly sounds = new Map<string, Blob>();
  async load() {
    try {
      const list = (await (await fetch('/api/interviews/speech/thinking')).json()) as { text: string; say: string }[];
      // One after the other: the call has more important things to fetch.
      for (const { text, say } of list) {
        if (this.sounds.has(text)) continue;
        const response = await fetch(`/api/interviews/speech/${say}`);
        if (response.ok) this.sounds.set(text, await response.blob());
      }
    } catch {
      /* then he thinks in silence */
    }
  }
  /** One he has not used yet while thinking about this. */
  pick(kind: Thinking, used: string) {
    const ready = thinking[kind].filter((text) => this.sounds.has(text) && !used.includes(text));
    if (!ready.length) return;
    const text = fresh(`thinking-${kind}`, ready);
    return { text, sound: this.sounds.get(text)! };
  }
}
const fillers = new Fillers();
/** How long he is quiet before each filler, in ms. There are no more than these: a calm person thinks quietly, and every filler can come back through the microphone. */
const QUIET_FOR = [1000, 3500];
/** The same when he has been quiet for the visitor already. */
const AFTER_RESPECT = [150, 3500];

/** He says who he is on the first call after the page has loaded, and never again. */
let introduced = false;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Time to read a line, which stands still while the call is paused. */
async function readFor(ms: number, held: () => boolean) {
  for (let left = ms; left > 0; left -= 100) {
    await pause(100);
    while (held()) await pause(100);
  }
}

/** Seconds of silence before he starts fooling about, does it again, and pauses the call. */
const QUIET = { first: 6, second: 13, pause: 20 };
/** Long enough to read a line he can't be heard saying. */
const reading = (text: string) => 1500 + text.length * 45;
/** By themselves, only computers listen while they play his voice: phones give the sound to one or the other. Our own ears can do both. */
const canOverhear = () => hearsItself() || matchMedia('(pointer: fine)').matches;

/** An advert is playing. */
const watching = () => document.querySelector<HTMLVideoElement>('.gallery video')?.paused === false;

class CallProblem extends Error {}

/** Shows the browser's permission question while it rings. A phone then lets go of the microphone again, or his voice would sound thin. */
async function allowMicrophone() {
  if (!(await prepareToListen())) throw new CallProblem(NO_SPEECH);
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    if (canOverhear()) return await openMic();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch (error) {
    throw new CallProblem((error as Error).name === 'NotFoundError' ? 'I could not find a microphone. You can type instead.' : BLOCKED);
  }
}

/** A spoken conversation: listen, think, answer aloud, listen again, until the visitor hangs up. */
export function useCall(ask: Ask, interrupt: () => void, guide: Guide, obey: (text: string) => boolean | string, nextStop: () => string | undefined, rest: () => void) {
  const [phase, setPhase] = useState<CallStatus>('idle');
  const [held, setHeld] = useState(false);
  /** What he is up to, unless the visitor has paused him. */
  const status = held && phase !== 'idle' && phase !== 'ended' ? 'paused' : phase;
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [problem, setProblem] = useState('');
  const run = useRef(0);
  const mute = useRef(false);
  const ear = useRef<Recognition | null>(null);
  const paused = useRef(false);
  const heardAt = useRef(0);
  /** The visitor is in the middle of a sentence. */
  const hearing = useRef(false);
  /** They went on after he had begun to think: called with all of it. */
  const wentOn = useRef<((all: string) => void) | null>(null);
  /** From here on only what comes after this is new. */
  const takeAll = useRef<(() => void) | null>(null);
  /** What he is mumbling while he thinks, so that he does not take it for the visitor. */
  const murmur = useRef('');
  /** He has a question, and has not begun to answer. */
  const thinkingNow = useRef(false);
  /** Cuts off what he is saying. */
  const cut = useRef<(() => void) | null>(null);
  const [lasted, setLasted] = useState(0);
  const since = useRef(0);

  const hangUp = useCallback((next: 'idle' | 'ended') => {
    run.current++;
    paused.current = false;
    setHeld(false);
    face.clear();
    player.stop();
    player.release();
    ear.current?.abort();
    ear.current = null;
    closeMic();
    cut.current?.();
    if (next === 'ended') setLasted(since.current ? Math.round((Date.now() - since.current) / 1000) : 0);
    since.current = 0;
    setPhase(next);
    setCaption(null);
  }, []);
  useEffect(() => () => hangUp('idle'), [hangUp]);

  /**
   * One turn of listening. A browser stops at the first pause, but people pause in the middle of a sentence, so it
   * keeps listening and puts the pieces together until they have really finished. Resolves with '' when nothing was said.
   * With `already` he has heard the question, and only listens for more of it.
   */
  const listen = useCallback(
    (atMost?: number, already = '') =>
      new Promise<string>((resolve, reject) => {
        let earlier = already; // what was said before the browser stopped
        let heard = already;
        let timer: ReturnType<typeof setTimeout>;
        let listening: Recognition;
        let given = already; // what he has taken as the whole of it
        takeAll.current = () => void (given = heard);
        hearing.current = false;
        const finish = () => {
          hearing.current = false;
          const mine = ear.current === listening; // not muted, paused or hung up meanwhile
          if (mine && heard && canOverhear()) {
            // He may be wrong about that, so he keeps listening until he starts to talk.
            given = heard;
            return resolve(heard);
          }
          if (mine) ear.current = null;
          resolve(mine ? heard : '');
          listening.abort();
        };
        const open = () => {
          const recognition = createRecognition(canOverhear())!;
          let piece = '';
          recognition.onresult = ({ results }) => {
            if (ear.current !== recognition) return;
            piece = transcript(results);
            if (!piece) return;
            hearingWent('well');
            heard = joined(earlier, piece);
            if (given) {
              const rest = wentOnAfter(given, heard, murmur.current);
              if (rest) wentOn.current?.(joined(given, rest));
              return;
            }
            hearing.current = true;
            heardAt.current = Date.now();
            if (face.now?.act === 'snack') void face.show('shock', 900); // caught with the cookie
            else face.clear();
            setCaption({ who: 'you', text: heard });
            if (stopsNow(heard)) brake(); // the page stands still before the sentence is over
            clearTimeout(timer);
            // A phone can't go on listening while he thinks, so there he waits longer first.
            timer = setTimeout(finish, patience(heard, settled(results)) + (!canOverhear() && respect(heard) ? 1200 : 0));
          };
          recognition.onspeechstart = () => {
            if (given || ear.current !== recognition) return;
            hearing.current = true;
            setTimeout(() => !heard && ear.current === recognition && (hearing.current = false), 3000); // it was only a noise
          };
          recognition.onerror = ({ error }) => {
            hearingWent(error);
            if (error === 'not-allowed') reject(new CallProblem(BLOCKED));
            else if (error !== 'no-speech' && error !== 'aborted') reject(new Error(error));
          };
          recognition.onend = () => {
            if (ear.current !== recognition) return clearTimeout(timer), resolve('');
            if (given) {
              ear.current = null;
              if (!thinkingNow.current || murmur.current) return;
              earlier = heard;
              try {
                open(); // browsers give up after a while, and the visitor may still go on
              } catch {
                /* then this is all of it */
              }
              return;
            }
            if (!heard) return resolve('');
            earlier = heard;
            clearTimeout(timer);
            timer = setTimeout(finish, patience(heard, true));
            try {
              if (piece) open();
            } catch {
              /* it won't start again: what was heard so far has to do */
            }
          };
          startHearing(recognition);
          ear.current = listening = recognition;
        };
        open();
        if (atMost) timer = setTimeout(() => !heard && finish(), atMost);
      }),
    [],
  );

  const back = useRef(false);
  /** Starts listening again in the middle of what he is saying. */
  const overhearing = useRef<(() => void) | null>(null);
  const deaf = useCallback(() => {
    const recognition = ear.current;
    ear.current = null; // drops anything half said
    recognition?.abort();
    closeMic(true);
  }, []);
  /** Pauses the call: he stops where he is, and the microphone is off. */
  const hold = useCallback(() => {
    if (paused.current) return;
    paused.current = true;
    hearing.current = false;
    setHeld(true);
    player.hold();
    deaf();
    face.clear();
  }, [deaf]);
  const resume = useCallback(() => {
    if (!paused.current) return;
    paused.current = false; // the conversation below is still waiting
    setHeld(false);
    if (!mute.current && canOverhear()) void openMic().catch(() => undefined);
    if (cut.current || thinkingNow.current) {
      player.release(); // and he goes on from the word he had come to
      overhearing.current?.();
      return;
    }
    player.release();
    setCaption(null);
    back.current = true;
  }, []);

  /** The visitor has gone quiet. He tries to get their attention, then pauses so the microphone isn't left on. */
  useEffect(() => {
    if (status !== 'listening') return;
    heardAt.current = Date.now();
    let done = 0;
    const timer = setInterval(() => {
      if (document.querySelector('.telling') || watching() || isGliding()) heardAt.current = Date.now(); // they are busy looking at something
      const quiet = (Date.now() - heardAt.current) / 1000;
      if (quiet < QUIET.first) return void (done = 0);
      if (quiet >= QUIET.pause) {
        hold();
        setCaption({ who: 'dinesh', text: fresh('paused', PAUSED) });
      } else if (done === 0 || (done === 1 && quiet >= QUIET.second)) {
        done++;
        const { act, line } = fresh('antics', ANTICS);
        void face.show(act, 5200);
        setCaption({ who: 'dinesh', text: line });
      }
    }, 250);
    return () => clearInterval(timer);
  }, [hold, status]);

  const start = useCallback(async () => {
    setProblem('');
    hangUp('idle');
    interrupt();
    const id = run.current;
    const live = () => id === run.current;
    player.unlock();
    void fillers.load();
    mute.current = false;
    setMuted(false);
    setPhase('calling');
    /** Fills the time until something is ready, without ever talking over it or going on and on. */
    const fill = async (ready: Promise<unknown>, kinds: Thinking[], given = () => false, waits = QUIET_FOR) => {
      let there = false;
      const over = ready.then(() => undefined, () => undefined).then(() => void (there = true));
      for (const [i, kind] of kinds.entries()) {
        await Promise.race([over, pause(waits[i])]);
        const filler = !there && live() && !given() && !paused.current && fillers.pick(kind, murmur.current);
        if (!filler) break;
        murmur.current += ` ${filler.text}`;
        await player.speak(filler.sound, () => setCaption({ who: 'dinesh', text: filler.text }));
      }
      await over;
    };
    /** Stops listening for the rest of the sentence. */
    const quiet = () => {
      wentOn.current = null;
      const recognition = ear.current;
      ear.current = null;
      recognition?.abort();
    };
    /**
     * He speaks on film only, so his voice always comes with his face. Anything else is shown to read.
     * Resolves with what the visitor said if they talked over him, and then he has stopped.
     */
    const say = async (answer: string | Thought, question = ''): Promise<string> => {
      quiet();
      const thought = typeof answer === 'string' ? undefined : answer;
      const wording = () => thought?.text ?? (answer as string);
      const about = thought?.lines[0]?.about;
      let over = '';
      let stopped = false;
      let done: () => void = () => undefined;
      const interrupted = new Promise<void>((resolve) => (done = resolve));
      cut.current = () => {
        stopped = true;
        player.stop();
        done();
      };
      let settle: ReturnType<typeof setTimeout>;
      let finished = false;
      let heardAll: () => void = () => undefined;
      let earlier = '';
      const overhear = () => {
        if (mute.current || paused.current || ear.current || (stopped && !over) || !live() || !canOverhear()) return;
        const recognition = createRecognition(true)!;
        ear.current = recognition;
        recognition.onresult = ({ results }) => {
          if (ear.current !== recognition || !live()) return;
          const words = earlier ? transcript(results) : interruption(transcript(results), wording());
          if (!words) return;
          over = joined(earlier, words);
          heardAt.current = Date.now();
          setCaption({ who: 'you', text: over });
          if (stopsNow(over)) brake();
          setPhase('listening');
          cut.current?.();
          clearTimeout(settle);
          finished = false;
          settle = setTimeout(() => ((finished = true), heardAll()), patience(over, settled(results)));
        };
        recognition.onerror = ({ error }) => hearingWent(error);
        recognition.onend = () => {
          if (ear.current !== recognition || finished) return;
          ear.current = null;
          earlier = over;
          setTimeout(overhear, over ? 60 : 300); // browsers give up after a while
        };
        try {
          startHearing(recognition);
        } catch {
          /* still letting go of the last one: he can be stopped with the button */
        }
      };

      let begun = false;
      const begin = () => {
        if (!live()) return;
        setPhase('speaking');
        if (!begun) {
          guide(wording(), question, 'begins', about);
          overhear();
          overhearing.current = overhear;
        }
        begun = true;
      };
      for (let i = 0; thought && !stopped && live(); i++) {
        if (i) await Promise.race([fill(thought.at(i).then((line) => line && thought.sound(i)), ['pause'], () => stopped), interrupted]);
        const line = await Promise.race([thought.at(i), interrupted.then(() => undefined)]);
        if (!line || stopped || !live()) break;
        const show = () => {
          begin();
          setCaption({ who: 'dinesh', text: line.text });
        };
        const sound = await Promise.race([thought.sound(i), interrupted.then(() => undefined)]);
        if (stopped || !live()) break;
        if (sound && (await player.speak(sound, show))) continue;
        if (stopped || !live()) break;
        show();
        await Promise.race([readFor(reading(line.text), () => paused.current), interrupted]);
      }
      // Written for him, never filmed: he says it in the voice of his free answers.
      let voiced = false;
      if (!thought) {
        const ready = voiceOf(wording());
        await Promise.race([fill(ready, ['pause'], () => stopped), interrupted]);
        const sound = await Promise.race([ready, interrupted.then(() => undefined)]);
        // "Okay, going back" is only worth hearing. Reading it would keep the visitor waiting.
        if (!sound && answerIdOf(wording())?.startsWith('did-')) return (cut.current = null), '';
        if (sound && !stopped && live()) {
          const sentences = wording().match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [wording()];
          const show = (share: number) => {
            let at = share * wording().length;
            const now = sentences.find((sentence) => (at -= sentence.length) < 0) ?? sentences.at(-1)!;
            if (live() && !stopped) setCaption({ who: 'dinesh', text: now.trim() });
          };
          voiced = await player.speak(sound, () => (begin(), show(0)), show);
        }
      }
      for (const part of thought || voiced ? [] : partsOf(wording())) {
        if (stopped || !live()) break;
        const onSentence = (sentence: string) => live() && !stopped && setCaption({ who: 'dinesh', text: sentence });
        if (part.film && (await player.say(part, { sound: true, onStart: begin, onSentence }))) continue;
        if (stopped || !live()) break;
        begin();
        onSentence(part.text);
        await Promise.race([readFor(reading(part.text), () => paused.current), interrupted]);
      }
      if (over && live() && !finished) await new Promise<void>((resolve) => (heardAll = resolve));
      cut.current = overhearing.current = null;
      const listening = ear.current;
      ear.current = null;
      listening?.abort();
      if (live()) guide(wording(), question, 'said', about);
      return over;
    };
    /** The visitor went on talking while he was thinking. Waits until they have really finished. */
    const hearOut = (all: string) =>
      new Promise<string>((resolve) => {
        setPhase('listening');
        let timer: ReturnType<typeof setTimeout>;
        const wait = (text: string) => {
          setCaption({ who: 'you', text });
          heardAt.current = Date.now();
          clearTimeout(timer);
          timer = setTimeout(() => (takeAll.current?.(), resolve(text)), patience(text, false));
        };
        wentOn.current = wait;
        wait(all);
      });
    try {
      await Promise.all([allowMicrophone(), pause(1600)]);
      if (!live()) return;
      setStartedAt((since.current = Date.now()));
      let next = await say(introduced ? inTurn('again', againGreetings) : callGreeting);
      introduced = true;

      let failures = 0;
      while (live()) {
        if (paused.current) {
          await pause(150);
          continue;
        }
        if (back.current) {
          back.current = false;
          next = await say(inTurn('again', againGreetings));
          continue;
        }
        // Showing the visitor around, he goes on by himself until somebody says something.
        const stop = !next && nextStop();
        if (stop) {
          await pause(500);
          if (!live()) return;
          next = await say(stop);
          // A phone can't listen while he talks, so he leaves room for a word after everything he shows.
          if (!next && live() && !canOverhear() && !mute.current && !paused.current) {
            setPhase('listening');
            next = await listen(1800).catch(() => '');
          }
          continue;
        }
        setPhase('listening');
        if (mute.current && !next) {
          await pause(150);
          continue;
        }
        let question = next;
        next = '';
        try {
          question ||= await listen();
          failures = 0;
        } catch (error) {
          if (error instanceof CallProblem) throw error;
          if (++failures === 3) throw error;
          // Whoever was listening can't: the other one may.
          if (/network|service|language|capture/.test((error as Error).message)) {
            await changeEars();
            if (canOverhear()) await openMic().catch(() => undefined);
          }
        }
        if (!live()) return;
        if (!question) {
          await pause(250);
          continue;
        }
        const done = obey(question);
        if (done === true) quiet();
        if (done === true) {
          await pause(80); // whatever they say next must not get lost
          continue;
        }
        if (done) question = done;
        setPhase('thinking');
        thinkingNow.current = true;
        let reply = '';
        const mood = moodOf(question);
        const thought = new Thought();
        murmur.current = '';
        const more = new Promise<string>((resolve) => (wentOn.current = resolve));
        const asking = ask(question, (answer, _, line) => {
          reply = answer;
          if (line) thought.add(line);
        }, true).finally(thought.end);
        if (!ear.current && !mute.current && !paused.current && canOverhear()) void listen(undefined, question).catch(() => undefined);
        const ready = Promise.race([asking, thought.at(0).then((line) => line && thought.sound(0))]);
        let whole = '';
        const interrupted = more.then((all) => {
          whole = all;
          interrupt();
          player.stop();
        });
        // He lets them finish, and works out the answer and its sound in the meantime.
        const calm = async () => {
          const quietFor = canOverhear() ? respect(question) : 0;
          while (!whole && live() && Date.now() - heardAt.current < quietFor) await pause(50);
          await fill(ready, [thinkingFor(question), 'more'], () => !!whole, quietFor ? AFTER_RESPECT : QUIET_FOR);
        };
        await Promise.race([Promise.all([calm(), mood && face.show(mood)]), interrupted]);
        thinkingNow.current = false;
        if (whole && live()) {
          // They had not finished: he forgets his answer and hears them out.
          next = await hearOut(whole);
          continue;
        }
        if (live() && thought.lines.length) {
          next = await say(thought, question);
          continue;
        }
        await asking;
        if (live() && !mood && answerIdOf(reply) === 'fallback') await face.show('shrug');
        if (live() && reply) next = await say(reply, question);
      }
    } catch (error) {
      if (!live()) return;
      setProblem(error instanceof CallProblem ? error.message : 'The call dropped because I could not hear you. Try again, or type instead.');
      hangUp('idle');
    }
  }, [ask, guide, hangUp, interrupt, listen, nextStop, obey]);

  const toggleMute = useCallback(() => {
    mute.current = !mute.current;
    setMuted(mute.current);
    if (mute.current) return deaf();
    if (canOverhear() && !paused.current) void openMic().catch(() => undefined);
    overhearing.current?.();
  }, [deaf]);

  /** He has something to say himself. If the visitor hasn't begun to speak, he takes his turn. */
  const speakUp = useCallback(() => {
    const recognition = ear.current;
    if (paused.current || cut.current || hearing.current || !recognition || Date.now() - heardAt.current < 1500) return;
    ear.current = null;
    recognition.abort();
  }, []);

  /** Stops the spoken answer so the visitor can talk. */
  const jumpIn = useCallback(() => {
    interrupt();
    rest();
    cut.current?.();
    player.stop();
  }, [interrupt, rest]);

  const live = status !== 'idle' && status !== 'ended';
  return { status, live, muted, caption, startedAt, problem, lasted, start, end: () => (rest(), hangUp('ended')), dismiss: () => hangUp('idle'), toggleMute, jumpIn, hold, resume, speakUp };
}
