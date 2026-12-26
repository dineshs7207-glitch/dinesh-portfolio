'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { languages, ziva, type Language } from '@/lib/ziva';
import { Holo } from './Holo';
import { tapName, useZiva } from './ZivaCorner';

const TRY: Record<Language, string[]> = {
  en: ['Who came by today?', 'Open the visitors page', 'Tell me a joke', 'Call me Commander', 'I had a long day'],
  te: ['ఈరోజు ఎవరు వచ్చారు?', 'విజిటర్స్ చూపించు', 'ఒక జోక్ చెప్పు', 'ఈరోజు చాలా అలసిపోయాను'],
  hi: ['आज कितने लोग आए?', 'विज़िटर पेज खोलो', 'एक चुटकुला सुनाओ', 'आज का दिन लंबा था'],
  es: ['¿Quién vino hoy?', 'Muéstrame las visitas', 'Cuéntame un chiste', 'Tuve un día largo'],
};
const STATUS = { asleep: 'Asleep. Tap her to wake her up.', quiet: 'Awake. Tap the microphone to talk.', listening: 'Listening. Just talk.', thinking: 'Thinking.', talking: 'Talking. Tap to stop her.' };

/** Ziva's own page: big, with the whole conversation, and what she knows about the owner. */
export function ZivaRoom() {
  const { doing, mood, shape, saying, hearing, problem, messages, notes, name, language, muted, loaded, link } = useZiva();
  const [text, setText] = useState('');
  const log = useRef<HTMLOListElement>(null);
  const awake = doing !== 'asleep';
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, hearing]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    void ziva.tell(text);
    setText('');
  };
  return (
    <>
      <div className="room">
        <section className="stage" data-doing={doing} aria-label="Ziva">
          <h1>Ziva</h1>
          <button type="button" className="orb" aria-label={tapName(doing)} onClick={() => ziva.tap()}>
            <Holo mood={mood} shape={shape} doing={doing === 'listening' || doing === 'talking' ? doing : undefined} level={ziva.level} />
          </button>
          <p className="said" data-wrong={!!problem} role="status">{problem || saying || hearing || STATUS[doing]}</p>
          {link && <a className="btn" href={link} target="_blank" rel="noreferrer">Open my site</a>}
          <div className="row">
            <button type="button" className={doing === 'asleep' ? 'gold' : ''} aria-pressed={doing === 'listening'} onClick={() => ziva.tap()}><i data-icon="mic" />{doing === 'asleep' ? 'Wake up, Ziva' : doing === 'listening' ? 'Stop listening' : doing === 'quiet' ? 'Talk' : 'Stop'}</button>
            <button type="button" aria-pressed={!muted} onClick={() => ziva.mute(!muted)}>{muted ? 'Voice is off' : 'Voice is on'}</button>
            {awake && <button type="button" onClick={() => ziva.sleep()}>Good night</button>}
          </div>
        </section>

        <section className="panel talk" aria-label="Conversation">
          <div className="head"><h2>Our conversation</h2>{messages.length > 0 && <button type="button" onClick={() => void ziva.clear()}>Clear it</button>}</div>
          <ol className="log" ref={log} tabIndex={0} aria-label="What was said">
            {loaded && !messages.length && !hearing && <li className="quiet">Nothing said yet. Wake her up, and say hello.</li>}
            {messages.map(({ role, content }, i) => <li key={i} data-who={role}><span className="who">{role === 'user' ? 'You' : 'Ziva'}</span>{content}</li>)}
            {hearing && <li data-who="user" data-now="true"><span className="who">You</span>{hearing}</li>}
          </ol>
          <div className="tries" aria-label="Things to say">{TRY[language].map((line) => <button key={line} type="button" onClick={() => void ziva.tell(line)}>{line}</button>)}</div>
          <form className="ask" onSubmit={send}>
            <input aria-label="Write to Ziva" placeholder="Or write to her" value={text} maxLength={1000} onChange={(event) => setText(event.target.value)} autoComplete="off" />
            <button className="gold" disabled={!text.trim()}>Send</button>
          </form>
        </section>
      </div>

      <div className="cols">
        <section className="panel">
          <div className="head"><h2>We speak</h2></div>
          <div className="tabs">{languages.map(([id, title, tag]) => <button key={id} type="button" lang={tag} aria-pressed={id === language} onClick={() => void ziva.speakIn(id)}>{title}</button>)}</div>
          <p className="quiet">She listens in this language and answers in it. You can also say &ldquo;speak Telugu&rdquo;.</p>
          <p className="quiet">She calls you <b>{name || '…'}</b>. To change it, say &ldquo;call me Commander&rdquo; or &ldquo;call me by my name&rdquo;.</p>
        </section>
        <section className="panel">
          <div className="head"><h2>What she remembers</h2></div>
          {!notes.length && <p className="quiet">Nothing yet. Say &ldquo;remember that I like filter coffee&rdquo;, and it shows up here.</p>}
          <ul className="list">{notes.map(({ id, note }) => <li key={id}><b>{note}</b><button type="button" onClick={() => void ziva.dropNote(id)}>Forget this</button></li>)}</ul>
        </section>
      </div>
    </>
  );
}
