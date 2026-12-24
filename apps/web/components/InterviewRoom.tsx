'use client';
import { useInterview } from '@/lib/use-interview';
import { useMicrophone } from '@/lib/use-microphone';
import { useSpeaker } from '@/lib/use-speaker';
import { person, suggestedQuestions } from '@portfolio/profile';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Avatar, type Mode } from './Avatar';
import { ChatWindow } from './ChatWindow';
import { DownloadIcon, MicIcon, OpenIcon, SendIcon, VoiceOffIcon, VoiceOnIcon } from './icons';

const LABELS: Record<Mode, string> = {
  ready: 'Live Interactive AI',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
};

export function InterviewRoom({ openingQuestion }: { openingQuestion?: string }) {
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const speaker = useSpeaker();
  const interview = useInterview(speaker.feed);
  const { stop } = speaker;
  const { ask: send, interrupt } = interview;

  const ask = useCallback(
    (question: string) => {
      stop();
      setNote('');
      setDraft('');
      void send(question);
    },
    [send, stop],
  );

  const mic = useMicrophone({
    onPartial: setDraft,
    onDone: (text) => (text ? ask(text) : setNote('I did not catch that. Tap the microphone to try again.')),
    onProblem: setNote,
  });

  const opened = useRef(false);
  useEffect(() => {
    if (!openingQuestion || opened.current) return;
    opened.current = true;
    window.history.replaceState(null, '', '/'); // a reload must not ask again
    // Next tick, so React's development double-mount can't cancel the request.
    setTimeout(() => ask(openingQuestion));
  }, [ask, openingQuestion]);

  const toggleMic = () => {
    if (!mic.listening) {
      stop();
      interrupt();
      setDraft('');
      setNote('Speak now. I answer when you pause.');
    }
    mic.toggle();
  };

  const mode: Mode = mic.listening ? 'listening' : interview.thinking ? 'thinking' : speaker.speaking ? 'speaking' : 'ready';

  return (
    <main id="room" data-mode={mode}>
      <Avatar mode={mode} />

      <div className="who glass">
        <h1>{person.name}</h1>
        <p>{person.role}</p>
        <div id="state" role="status"><i /><span>{LABELS[mode]}</span></div>
      </div>

      <button id="voice" type="button" className="btn" aria-pressed={speaker.on} aria-label="Spoken answers" onClick={speaker.toggle}>
        {speaker.on ? <VoiceOnIcon /> : <VoiceOffIcon />}
        <span>{speaker.on ? 'Voice on' : 'Voice off'}</span>
      </button>

      <ChatWindow messages={interview.messages} onReset={() => { stop(); mic.cancel(); setNote(''); interview.reset(); }} />

      <div className="ask">
        <form id="bar" className="glass" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { mic.cancel(); ask(draft); } }}>
          <button type="button" id="mic" aria-label="Ask with your microphone" aria-pressed={mic.listening} onClick={toggleMic}><MicIcon /></button>
          <span className="wave" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</span>
          <input id="q" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} autoComplete="off" aria-label="Your question" placeholder="Speak or type a question" />
          <button id="send" aria-label="Send question"><SendIcon /></button>
        </form>
        <div className="chips">
          {suggestedQuestions.map((question) => (
            <button key={question} type="button" onClick={() => { mic.cancel(); ask(question); }}>{question}</button>
          ))}
        </div>
        <p id="note" role="status">{note}</p>
      </div>

      <nav className="side" aria-label="Portfolio and resume">
        <Link className="btn dark" href="/portfolio">View portfolio <OpenIcon /></Link>
        <a className="btn" href="/resume.pdf" download="Dinesh-Sarikonda-Resume.pdf">Download resume <DownloadIcon /></a>
      </nav>
    </main>
  );
}
