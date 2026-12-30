'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { GoLink } from './actions';
import { useStage } from './Stage';

const KEY = 'met';

/** His picture beside his name leads to the talk room. On a first visit it waves and says so, then keeps quiet. */
export function MeLink({ hint = false }: { hint?: boolean }) {
  const { call } = useStage();
  const [tell, setTell] = useState(false);

  useEffect(() => {
    if (!hint || sessionStorage.getItem(KEY)) return;
    const done = () => (setTell(false), sessionStorage.setItem(KEY, '1'));
    const start = setTimeout(() => setTell(true), 1800);
    const end = setTimeout(done, 12_000);
    const onScroll = () => scrollY > 160 && done();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => (clearTimeout(start), clearTimeout(end), window.removeEventListener('scroll', onScroll));
  }, [hint]);

  const telling = tell && !call.live;
  return (
    <span className="me-link" data-telling={telling}>
      <GoLink className="me" href="/talk" label={`Talk to ${person.name}`}>
        <span className="face"><Image src="/face.jpg" alt="" width={40} height={40} /></span>
        <span className="name">{person.name.split(' ')[0]}<span> {person.name.split(' ').slice(1).join(' ')}</span></span>
      </GoLink>
      {telling && <span className="hello" role="status">Tap my picture and talk to me</span>}
    </span>
  );
}
