'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { CheckIcon, DownloadIcon } from './icons';
import { Layer } from './Layer';
import type { Point } from './Stage';

export function ResumeDialog({ open, from, onClose }: { open: boolean; from?: Point; onClose: () => void }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const close = setTimeout(onClose, 1500);
    const reset = setTimeout(() => setSaved(false), 2000);
    return () => { clearTimeout(close); clearTimeout(reset); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per download
  }, [saved]);

  const download = () => {
    const link = document.createElement('a');
    link.href = '/resume.pdf';
    link.download = 'Dinesh-Sarikonda-Resume.pdf';
    link.click();
    setSaved(true);
  };

  return (
    <Layer open={open} from={from} onClose={onClose} label="Download resume" className="resume">
      <Image className="sheet-preview" src="/resume-page.jpg" alt="First page of the resume" width={600} height={776} />
      <div>
        <h2>{saved ? 'Your download has started' : 'Download my resume?'}</h2>
        <p role="status">{saved ? 'Look in your downloads folder.' : `${person.name}, ${person.role}. PDF, 6 pages.`}</p>
        <div className="row">
          <button type="button" className="btn dark" data-saved={saved} disabled={saved} onClick={download}>
            {saved ? <>Downloaded <CheckIcon /></> : <>Download <DownloadIcon /></>}
          </button>
          {!saved && <button type="button" className="btn" onClick={onClose}>Not now</button>}
        </div>
      </div>
    </Layer>
  );
}
