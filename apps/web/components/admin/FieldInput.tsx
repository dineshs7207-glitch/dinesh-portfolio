'use client';
import { projects, type Field } from '@portfolio/profile';
import { useId, useState } from 'react';
import { ask, problem } from '@/lib/admin';

const MOST_PIXELS = 2000;

/** Photos straight from a phone are far larger than any screen shows. */
async function smaller(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => undefined);
  if (!picture) throw new Error('That is not a picture I can use. Try a JPG, PNG or WebP.');
  const scale = Math.min(1, MOST_PIXELS / Math.max(picture.width, picture.height));
  if (scale === 1 && file.size < 1_500_000) return file;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(picture.width * scale), Math.round(picture.height * scale)];
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('That picture did not work. Try another one.'))), 'image/webp', 0.88));
}

function PickPicture({ label, onPick }: { label: string; onPick: (src: string) => void }) {
  const [said, setSaid] = useState('');
  return (
    <>
      <label className="btn pick">{label}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async ({ target }) => {
          const file = target.files?.[0];
          target.value = '';
          if (!file) return;
          setSaid('Sending the picture.');
          try {
            onPick((await ask<{ src: string }>('media', 'POST', await smaller(file))).src);
            setSaid('');
          } catch (error) {
            setSaid(problem(error));
          }
        }} />
      </label>
      {said && <p className="quiet" role="status">{said}</p>}
    </>
  );
}

/** Several of something, each with a way to move it up or take it out. */
function Rows<T>({ items, empty, add, onChange, children }: { items: T[]; empty: T; add: string; onChange: (items: T[]) => void; children: (item: T, set: (item: T) => void, i: number) => React.ReactNode }) {
  const up = (i: number) => onChange(items.map((item, at) => (at === i - 1 ? items[i] : at === i ? items[i - 1] : item)));
  return (
    <div className="rows">
      {items.map((item, i) => (
        <div key={i} className="one">
          <div>{children(item, (next) => onChange(items.map((old, at) => (at === i ? next : old))), i)}</div>
          <button type="button" className="small" aria-label={`Move up, ${i + 1}`} title="Move up" disabled={i === 0} onClick={() => up(i)}>↑</button>
          <button type="button" className="small" aria-label={`Take out, ${i + 1}`} title="Take out" onClick={() => onChange(items.filter((_, at) => at !== i))}>×</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, empty])}>{add}</button>
    </div>
  );
}

type Shot = { src: string; title: string; text: string; phone?: boolean };

/** One thing to fill in, in the way that suits it. */
export function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (value: unknown) => void }) {
  const id = useId();
  const { kind, label, most, needed, halves = ['', ''] } = field;
  const text = (value as string | undefined) ?? '';
  const group = (inside: React.ReactNode) => <fieldset><legend>{label}{!needed && <small> if you like</small>}</legend>{inside}</fieldset>;

  switch (kind) {
    case 'yes':
      return <label className="check"><input type="checkbox" checked={!!value} onChange={({ target }) => onChange(target.checked || undefined)} />{label}</label>;
    case 'text':
      return <label htmlFor={id}>{label}{!needed && <small> if you like</small>}<textarea id={id} value={text} maxLength={most} rows={Math.min(8, Math.max(2, Math.ceil(text.length / 60)))} onChange={({ target }) => onChange(target.value)} /></label>;
    case 'project':
      return (
        <label htmlFor={id}>{label}
          <select id={id} value={text} onChange={({ target }) => onChange(target.value)}>
            <option value="">None</option>
            {text && !projects.some((project) => project.id === text) && <option value={text}>Hidden project</option>}
            {projects.map((project) => <option key={project.id} value={project.id}>{project.company}</option>)}
          </select>
        </label>
      );
    case 'image':
      return group(<div className="picture">{text && <img src={text} alt="" />}<PickPicture label={text ? 'Change the picture' : 'Add a picture'} onPick={onChange} />{text && !needed && <button type="button" onClick={() => onChange(undefined)}>Take it out</button>}</div>);
    case 'lines':
      return group(
        <Rows items={(value as string[] | undefined) ?? []} empty="" add="Add a line" onChange={onChange}>
          {(line, set, i) => <textarea aria-label={`${label}, ${i + 1}`} value={line} maxLength={most} rows={Math.max(1, Math.ceil(line.length / 52))} onChange={({ target }) => set(target.value)} />}
        </Rows>);
    case 'pairs':
      return group(
        <Rows items={(value as [string, string][] | undefined) ?? []} empty={['', '']} add="Add one" onChange={onChange}>
          {([a, b], set, i) => (
            <div className="pair">
              <input aria-label={`${halves[0]}, ${i + 1}`} placeholder={halves[0]} value={a} maxLength={most} onChange={({ target }) => set([target.value, b])} />
              <input aria-label={`${halves[1]}, ${i + 1}`} placeholder={halves[1]} value={b} maxLength={most} onChange={({ target }) => set([a, target.value])} />
            </div>
          )}
        </Rows>);
    case 'levels':
      return group(
        <Rows items={(value as [string, number][] | undefined) ?? []} empty={['', 80]} add="Add a tool" onChange={onChange}>
          {([name, level], set, i) => (
            <div className="pair level">
              <input aria-label={`Tool, ${i + 1}`} placeholder="Tool" value={name} maxLength={most} onChange={({ target }) => set([target.value, level])} />
              <input type="number" inputMode="numeric" min={0} max={100} aria-label={`Out of 100, ${name || i + 1}`} value={level} onChange={({ target }) => set([name, target.value === '' ? ('' as unknown as number) : Number(target.value)])} />
            </div>
          )}
        </Rows>);
    case 'shots': {
      const shots = (value as Shot[] | undefined) ?? [];
      return group(
        <>
          {shots.map((shot, i) => {
            const set = (change: Partial<Shot>) => onChange(shots.map((old, at) => (at === i ? { ...old, ...change } : old)));
            return (
              <div key={shot.src} className="shot-row">
                <img src={shot.src} alt="" />
                <div>
                  <input aria-label={`Title of picture ${i + 1}`} placeholder="Title" value={shot.title} maxLength={most} onChange={({ target }) => set({ title: target.value })} />
                  <input aria-label={`Text under picture ${i + 1}`} placeholder="What it shows" value={shot.text} maxLength={most} onChange={({ target }) => set({ text: target.value })} />
                  <div className="row">
                    <label className="check"><input type="checkbox" checked={!!shot.phone} onChange={({ target }) => set({ phone: target.checked || undefined })} />Taken on a phone</label>
                    <button type="button" className="small" disabled={i === 0} aria-label={`Move picture ${i + 1} up`} onClick={() => onChange(shots.map((old, at) => (at === i - 1 ? shots[i] : at === i ? shots[i - 1] : old)))}>↑</button>
                    <button type="button" className="small" aria-label={`Take picture ${i + 1} out`} onClick={() => onChange(shots.filter((_, at) => at !== i))}>×</button>
                  </div>
                </div>
              </div>
            );
          })}
          {shots.length < 12 && <PickPicture label="Add a picture" onPick={(src) => onChange([...shots, { src, title: '', text: '' }])} />}
        </>);
    }
    default:
      return <label htmlFor={id}>{label}{!needed && <small> if you like</small>}<input id={id} type={kind === 'link' ? 'url' : kind === 'email' ? 'email' : 'text'} value={text} maxLength={most} placeholder={kind === 'link' ? 'https://' : undefined} onChange={({ target }) => onChange(target.value)} /></label>;
  }
}
