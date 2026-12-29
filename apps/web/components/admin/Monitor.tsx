'use client';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { ask, problem } from '@/lib/admin';
import { ziva, type Mark } from '@/lib/ziva';
import { useZiva } from './ZivaCorner';

export interface Result { ok: boolean; problem?: string; name?: string; title?: string; url?: string; marks?: Mark[] }
export type Press = 'click' | 'double' | 'right';
export type Do = (act: { act: string; text?: string; key?: string; x?: number; y?: number; n?: number; amount?: number }) => Promise<Result | undefined>;

const PROBLEMS: Record<string, string> = {
  notfound: 'I can’t find that on the screen.', blocked: 'Windows doesn’t let anybody but you touch that window.', off: 'The laptop is not connected any more.', late: 'The laptop did not answer in time.',
  unreachable: 'That page does not open.', gone: 'The browser is not ready yet. Try again in a minute.', wall: 'This site wants to see that a person is here. Tap what it asks for.',
};
const NAMED: Record<string, string> = { Enter: 'enter', Backspace: 'backspace', Delete: 'delete', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Home: 'home', End: 'end', PageUp: 'pageup', PageDown: 'pagedown' };

/** What is done by hand on a computer, and what came of it. `extra` goes along every time, and has to stay the same object. */
export function useHands(path: string, extra?: object) {
  const [said, setSaid] = useState('');
  const [last, setLast] = useState<Result>();
  const [press, setPress] = useState<Press>('click');
  const line = useRef<Promise<unknown>>(Promise.resolve());
  /** One after the other, so that letters arrive in the order they were typed. */
  const act: Do = (what) => {
    const done = line.current.then(async () => {
      try {
        const result = await ask<Result>(path, 'POST', { ...extra, ...what });
        ziva.mark(result.marks ?? []);
        setLast(result);
        setSaid(result.ok ? (result.marks && !result.marks.length ? 'I see nothing here that can be pressed.' : '') : (PROBLEMS[result.problem ?? ''] ?? 'That did not work.'));
        return result;
      } catch (error) {
        setSaid(problem(error));
      }
    });
    line.current = done;
    return done;
  };
  return { act, said, last, press, setPress };
}

interface Props {
  name: string;
  /** Where its pictures come from. */
  from: string;
  act: Do;
  lost: () => Promise<void>;
  onSize?: (size: [number, number]) => void;
  /** Whether the numbers belong to this screen. */
  marked: boolean;
  /** What a tap does. On a web page it is always a click, and a finger moves the page. */
  press?: Press;
  setPress?: (press: Press) => void;
  web?: boolean;
}

/** The screen of a computer, live. A click on it is a click there. */
export function Monitor({ name, from, act, lost, onSize, marked, press = 'click', setPress, web }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<[number, number]>();
  const finger = useRef<{ y: number; moved: boolean }>(undefined);
  const single = useRef<ReturnType<typeof setTimeout>>(undefined);
  const told = useRef(onSize);
  const { marks } = useZiva();

  // Asks for the next picture as soon as one has come. Nothing is sent from the laptop while nobody looks.
  useEffect(() => {
    const over = new AbortController();
    const { signal } = over;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    void (async () => {
      let after = '0';
      while (!signal.aborted) {
        if (document.hidden) {
          await wait(500);
          continue;
        }
        try {
          const response = await fetch(`/api/admin/${from}after=${after}`, { signal });
          if (response.status === 200) {
            after = response.headers.get('x-picture') ?? after;
            const picture = await createImageBitmap(await response.blob());
            const { current } = canvas;
            if (!current || signal.aborted) return;
            if (current.width !== picture.width || current.height !== picture.height) {
              [current.width, current.height] = [picture.width, picture.height];
              setSize([picture.width, picture.height]);
              told.current?.([picture.width, picture.height]);
            }
            current.getContext('2d')!.drawImage(picture, 0, 0);
            picture.close();
          } else if (response.status !== 204) {
            await lost();
            await wait(1500);
          }
        } catch {
          if (!signal.aborted) await wait(1500);
        }
      }
    })();
    return () => {
      over.abort();
      clearTimeout(single.current);
    };
  }, [lost, from]);

  const at = (event: MouseEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const part = (value: number) => Math.min(1, Math.max(0, value));
    return { x: part((event.clientX - box.left) / box.width), y: part((event.clientY - box.top) / box.height) };
  };
  const onClick = (event: MouseEvent) => {
    const place = at(event);
    clearTimeout(single.current);
    if (web) {
      if (!finger.current?.moved) void act({ act: 'click', ...place });
      return;
    }
    if (event.detail > 1) return void act({ act: 'double', ...place });
    // A second click may follow, and two single ones are not the same as a double one.
    if (press === 'click' && matchMedia('(pointer: fine)').matches) single.current = setTimeout(() => void act({ act: 'click', ...place }), 240);
    else {
      void act({ act: press, ...place });
      setPress?.('click');
    }
  };
  const onMove = (event: PointerEvent) => {
    const { current } = finger;
    if (!current || event.pointerType !== 'touch') return;
    const far = current.y - event.clientY;
    if (Math.abs(far) < 26) return;
    finger.current = { y: event.clientY, moved: true };
    void act({ act: 'scroll', amount: Math.max(-30, Math.min(30, Math.round((far / canvas.current!.clientHeight) * 9) || Math.sign(far))) });
  };
  const onKey = (event: KeyboardEvent) => {
    // Tab and Escape stay with this page, or somebody without a mouse could never leave.
    const command = event.ctrlKey || event.metaKey;
    const key = NAMED[event.key] ?? (command && /^[a-z0-9]$/i.test(event.key) ? event.key.toLowerCase() : '');
    if (key) void act({ act: 'key', key: `${command ? 'ctrl+' : ''}${event.altKey ? 'alt+' : ''}${event.shiftKey ? 'shift+' : ''}${key}` });
    else if (event.key.length === 1 && !command) void act({ act: 'type', text: event.key });
    else return;
    event.preventDefault();
  };
  // The page must not scroll along, and React listens to the wheel in a way that can't stop that.
  const turn = useRef(act);
  useEffect(() => {
    turn.current = act;
  });
  useEffect(() => {
    const { current } = canvas;
    let sum = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      if (document.activeElement !== current) return;
      event.preventDefault();
      sum += event.deltaY;
      timer ??= setTimeout(() => {
        const amount = Math.max(-30, Math.min(30, Math.round(sum / 60) || Math.sign(sum)));
        sum = 0;
        timer = undefined;
        if (amount) void turn.current({ act: 'scroll', amount });
      }, 120);
    };
    current?.addEventListener('wheel', wheel, { passive: false });
    return () => {
      current?.removeEventListener('wheel', wheel);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="monitor" style={{ aspectRatio: size ? `${size[0]}/${size[1]}` : '16/10', maxWidth: `calc(${web && size && size[0] < size[1] ? 54 : 82}dvh * ${size ? size[0] / size[1] : 1.6})` }}>
      <canvas ref={canvas} tabIndex={0} data-web={web} onPointerDown={(event) => (finger.current = { y: event.clientY, moved: false })} onPointerMove={web ? onMove : undefined} role="application" aria-label={`The screen of ${name}. Click on it, and what you type goes there. Tab leaves it.`} onClick={onClick} onContextMenu={(event) => { event.preventDefault(); void act({ act: 'right', ...at(event) }); }} onKeyDown={onKey} />
      {marked && marks.map((mark) => (
        <button key={mark.n} type="button" className="mark" aria-label={`${mark.n}, ${mark.name}`} title={mark.name} style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%` }} onClick={() => void act({ act: 'click', n: mark.n })}>{mark.n}</button>
      ))}
    </div>
  );
}

/** The buttons under a screen: keys a phone doesn't have, and a box to type in. */
export function Hands({ act, where, press, setPress }: { act: Do; where: string; press?: Press; setPress?: (press: Press) => void }) {
  const { marks } = useZiva();
  const type = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get('text'));
    form.reset();
    if (text) void act({ act: 'type', text });
  };
  const key = (words: string, name: string) => <button type="button" onClick={() => void act({ act: 'key', key: name })}>{words}</button>;
  return (
    <>
      {setPress && (
        <div className="tabs" role="group" aria-label="What a tap does">
          {([['click', 'Click'], ['double', 'Double click'], ['right', 'Right click']] as const).map(([id, words]) => <button key={id} type="button" aria-pressed={press === id} onClick={() => setPress(id)}>{words}</button>)}
        </div>
      )}
      <form className="ask" onSubmit={type}><input name="text" aria-label={`Text to type on the ${where}`} placeholder="Text to type there" maxLength={2000} autoComplete="off" /><button>Type it</button></form>
      <div className="row">
        {key('Enter', 'enter')}{key('Erase', 'backspace')}
        {setPress && <>{key('Tab', 'tab')}{key('Esc', 'escape')}{key('Back', 'alt+left')}</>}
        <button type="button" onClick={() => void act({ act: 'scroll', amount: -6 })}>Scroll up</button><button type="button" onClick={() => void act({ act: 'scroll', amount: 6 })}>Scroll down</button>
        {setPress && key('Show desktop', 'win+d')}
        <button type="button" onClick={() => (marks.length ? ziva.mark([]) : void act({ act: 'look' }))}>{marks.length ? 'Hide numbers' : 'Show numbers'}</button>
      </div>
    </>
  );
}
