'use client';
import { useEffect, useState } from 'react';

const CASES = [
  { id: 'C-104', person: 'Maya R.', move: 'Toronto to Berlin', start: '1 March', need: 'work permit' },
  { id: 'C-105', person: 'Jonas K.', move: 'Oslo to Chicago', start: '15 April', need: 'tax registration' },
  { id: 'C-106', person: 'Aiko T.', move: 'Osaka to London', start: '2 June', need: 'family relocation' },
];
const STEPS = ['Read the form', 'Pull out details', 'Draft a reply', 'Wait for a person', 'Send'];
const REVIEW = 3;

export function Cases() {
  const [picked, setPicked] = useState(0);
  const [step, setStep] = useState(-1); // -1 is not started
  const [version, setVersion] = useState(1);
  const item = CASES[picked];
  const running = step >= 0 && step < REVIEW;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep((now) => now + 1), 1000);
    return () => clearTimeout(timer);
  }, [running, step]);

  const choose = (i: number) => { setPicked(i); setStep(-1); setVersion(1); };
  const draft = `Hello ${item.person.split(' ')[0]}, we have what we need for your ${item.need}. Your move from ${item.move} is planned for ${item.start}.${version > 1 ? ' Your case manager will call you this week to go through the next steps.' : ''}`;

  return (
    <div className="board">
      <div className="pick" role="group" aria-label="Case">
        {CASES.map((c, i) => <button type="button" key={c.id} data-tour={`case-${i}`} aria-pressed={i === picked} onClick={() => choose(i)}><b>{c.person}</b>{c.move}</button>)}
      </div>
      <ol className="track" data-tour="steps">
        {STEPS.map((name, i) => <li key={name} data-state={step > i || step === STEPS.length ? 'done' : step === i ? 'now' : 'next'}>{name}</li>)}
      </ol>
      {step >= 2 && (
        <dl className="found"><div><dt>Move</dt><dd>{item.move}</dd></div><div><dt>Start</dt><dd>{item.start}</dd></div><div><dt>Needs</dt><dd>{item.need}</dd></div></dl>
      )}
      {step >= REVIEW && <blockquote data-tour="draft"><b>Draft {version}</b>{draft}</blockquote>}
      <div className="row" aria-live="polite">
        {step < REVIEW && <button type="button" className="btn dark" data-tour="run" disabled={running} onClick={() => setStep(0)}>{running ? 'Working...' : 'Run this case'}</button>}
        {step === REVIEW && (
          <>
            <button type="button" className="btn dark" data-tour="approve" onClick={() => setStep(STEPS.length)}>Approve and send</button>
            {version === 1 && <button type="button" className="btn" data-tour="back" onClick={() => { setVersion(2); setStep(2); }}>Send back</button>}
          </>
        )}
        {step === STEPS.length && <p className="good">Sent, after a person approved it.</p>}
      </div>
    </div>
  );
}
