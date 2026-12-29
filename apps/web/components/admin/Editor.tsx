'use client';
import { applyContent, fieldsFor, fullContent, isOriginal, sectionIds, sections, valueAt, withValue, type Content, type FullContent, type Item, type Section } from '@portfolio/profile';
import { useEffect, useMemo, useState } from 'react';
import { ask, problem, slug, when } from '@/lib/admin';
import { FieldInput } from './FieldInput';
import { Meetings } from './Meetings';

export interface Saved { version: number; content: Content; versions: { id: number; note: string; at: string }[] }
/** `fresh` marks one that isn't on the server yet: it gets its place in the address from its name when it is saved. */
type Draft = Item & { fresh?: boolean };

/** Where on the site it can be seen. */
const addressOf = (section: Section, item: Draft) => (section === 'projects' ? `/?project=${item.id}` : section === 'websites' ? `/?website=${item.id}` : section === 'intro' ? '/' : section === 'jobs' ? `/?see=at-${item.logo}` : `/?see=${item.id}`);

export function Editor() {
  const [saved, setSaved] = useState<Saved>();
  const [draft, setDraft] = useState<FullContent>();
  const [section, setSection] = useState<Section>('projects');
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState('');
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);

  const take = (next: Saved, keep?: FullContent) => {
    applyContent(next.content);
    setSaved(next);
    setDraft(keep ?? fullContent(next.content));
  };
  useEffect(() => void ask<Saved>('content').then(take, (error) => setWrong(problem(error))), []);

  const live = useMemo(() => saved && fullContent(saved.content), [saved]);
  const changed = draft && live ? sectionIds.filter((id) => JSON.stringify(draft[id]) !== JSON.stringify(live[id])) : [];
  const unsaved = changed.length > 0;
  useEffect(() => {
    if (!unsaved) return;
    const hold = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', hold);
    return () => window.removeEventListener('beforeunload', hold);
  }, [unsaved]);

  if (!saved || !draft) return <p className="lead" role="status">{wrong || 'Getting your portfolio.'}</p>;
  const spec = sections[section];
  const items = (section === 'intro' ? [draft.intro] : draft[section]) as unknown as Draft[];
  const item = items[Math.min(at, items.length - 1)];
  const put = (next: Draft[]) => {
    setSaid('');
    setWrong('');
    setDraft({ ...draft, [section]: section === 'intro' ? next[0] : next });
  };
  const change = (next: Draft) => put(items.map((old) => (old === item ? next : old)));
  const show = (next: Section) => (setSection(next), setAt(0));
  const add = () => {
    put([{ [spec.id]: '', fresh: true }, ...items]);
    setAt(0);
  };
  const move = (by: number) => {
    const to = at + by;
    put(items.map((old, i) => (i === to ? items[at] : i === at ? items[to] : old)));
    setAt(to);
  };

  const save = async () => {
    setBusy(true);
    setSaid('');
    setWrong('');
    let now = saved;
    let keep = draft;
    try {
      for (const id of changed) {
        let value: unknown = draft[id];
        if (id !== 'intro') {
          const { id: key, title } = sections[id];
          const taken = new Set(sectionIds.flatMap((other) => (other === 'intro' ? [] : (keep[other] as unknown as Draft[]).map((one) => String(one[sections[other].id])))));
          value = (draft[id] as unknown as Draft[]).map(({ fresh, ...one }) => {
            if (!fresh) return one;
            const base = slug(String(one[title] ?? ''), 34) || sections[id].one.replace(/\s/g, '-');
            let name = base;
            for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
            taken.add(name);
            return { ...one, [key]: name };
          });
        }
        now = await ask<Saved>(`content/${id}`, 'PUT', { value, basedOn: now.version });
        keep = { ...keep, [id]: fullContent(now.content)[id] };
      }
      take(now);
      setSaid('It is live. Your site shows it now.');
    } catch (error) {
      take(now, keep); // what did get saved is saved; the rest is still here to fix
      setWrong(problem(error));
    }
    setBusy(false);
  };
  const goBack = async (what: () => Promise<Saved>, done: string) => {
    setBusy(true);
    setWrong('');
    try {
      take(await what());
      setAt(0);
      setSaid(done);
    } catch (error) {
      setWrong(problem(error));
    }
    setBusy(false);
  };

  const original = item && isOriginal(section, item[spec.id]);
  return (
    <>
      <h1>Change anything on your portfolio</h1>
      <div className="tabs" role="group" aria-label="Part of the site">
        {sectionIds.map((id) => <button type="button" key={id} aria-pressed={id === section} onClick={() => show(id)}>{sections[id].label}{changed.includes(id) && <i title="Not live yet" />}</button>)}
      </div>
      <div className="cols editor">
        {section !== 'intro' && (
          <section className="panel">
            <div className="head"><h2>{spec.label}</h2><button type="button" onClick={add}>Add new</button></div>
            <ul className="pick-list">
              {items.map((one, i) => (
                <li key={`${String(one[spec.id])}${i}`}>
                  <button type="button" aria-pressed={one === item} onClick={() => setAt(i)}><b>{String(one[spec.title] || `New ${spec.one}`)}</b><span>{one.hidden ? 'Hidden from your site' : String(one[spec.under] ?? '')}</span></button>
                </li>
              ))}
            </ul>
            {section === 'projects' && <p className="quiet">Your home page shows three of these, others on every visit.</p>}
          </section>
        )}
        {item && (
          <section className="panel grow" aria-label={`Edit ${String(item[spec.title] || `the new ${spec.one}`)}`} key={`${section}${at}`}>
            {section !== 'intro' && (
              <div className="row tools">
                <button type="button" disabled={at === 0} onClick={() => move(-1)}>Move up</button>
                <button type="button" disabled={at === items.length - 1} onClick={() => move(1)}>Move down</button>
                <button type="button" onClick={() => change({ ...item, hidden: item.hidden ? undefined : true })}>{item.hidden ? 'Show on my site' : 'Hide from my site'}</button>
                {!original && <button type="button" onClick={() => { put(items.filter((one) => one !== item)); setAt(Math.max(0, at - 1)); }}>Delete</button>}
                {!item.fresh && !item.hidden && <a className="btn" href={addressOf(section, item)} target="_blank" rel="noreferrer">See it on my site</a>}
              </div>
            )}
            {fieldsFor(section, item).map((field) => <FieldInput key={field.key} field={field} value={valueAt(item, field.key)} onChange={(value) => change(withValue(item, field.key, value))} />)}
          </section>
        )}
      </div>
      {section === 'intro' && <Meetings />}
      <section className="panel">
        <details className="history">
          <summary>Earlier versions</summary>
          <p>Go back to how your site was at any time. Going back can be undone too.</p>
          <ul className="list">
            {saved.versions.map(({ id, note, at: time }) => (
              <li key={id}><b>{note}</b><span>{id === saved.version ? 'On your site now' : when(time)}</span>
                {id !== saved.version && <button type="button" disabled={busy || unsaved} onClick={() => void goBack(() => ask<Saved>('content/restore', 'POST', { version: id, basedOn: saved.version }), `Your site is back to how it was ${when(time)}.`)}>Go back to this</button>}</li>
            ))}
            <li><b>The original site</b><span>Before any change here</span>
              {saved.version > 0 && Object.keys(saved.content).length > 0 && <button type="button" disabled={busy || unsaved} onClick={() => void goBack(() => ask<Saved>('content/restore', 'POST', { version: 0, basedOn: saved.version }), 'Your site is back to the original.')}>Go back to this</button>}</li>
          </ul>
          {unsaved && <p className="quiet">Put your changes live or drop them first.</p>}
        </details>
      </section>
      <p className="quiet">The visitor bot learns your changes too. Its filmed answers and your resume file stay as they were recorded.</p>
      <div className="savebar" data-on={unsaved || !!said || !!wrong}>
        <p role="status" className={wrong ? 'wrong' : ''}>{wrong || said || (unsaved && `Not live yet: ${changed.map((id) => sections[id].label).join(', ')}`)}</p>
        {unsaved && <><button type="button" disabled={busy} onClick={() => { setDraft(fullContent(saved.content)); setAt(0); setWrong(''); }}>Drop them</button><button type="button" className="gold" disabled={busy} onClick={() => void save()}>{busy ? 'Saving' : 'Put it live'}</button></>}
        {!unsaved && said && <a className="btn" href="/" target="_blank" rel="noreferrer">See my site</a>}
      </div>
    </>
  );
}
