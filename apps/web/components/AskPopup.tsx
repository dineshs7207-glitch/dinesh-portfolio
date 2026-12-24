'use client';
import { person } from '@portfolio/profile';
import { ChatLog } from './ChatLog';
import { Chips } from './Chips';
import { Composer } from './Composer';
import { CloseIcon } from './icons';
import { Avatar } from './Avatar';
import { Layer } from './Layer';
import { useStage, type Point } from './Stage';

export function AskPopup({ open, from, onClose }: { open: boolean; from?: Point; onClose: () => void }) {
  const { conversation } = useStage();
  return (
    <Layer open={open} from={from} onClose={onClose} label={`Talk to ${person.name}`} className="popup">
      <div className="portrait">
        <Avatar mode={conversation.thinking ? 'thinking' : 'ready'} sizes="400px" />
        <div className="tag"><b>{person.name}</b>AI version</div>
      </div>
      <div className="talk">
        <header>
          <h2>Let&apos;s talk</h2>
          {conversation.messages.length > 0 && <button type="button" className="text" onClick={conversation.reset}>Start over</button>}
          <button type="button" className="round" aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </header>
        <ChatLog />
        {conversation.messages.length === 0 && <Chips />}
        <Composer onCall={onClose} />
      </div>
    </Layer>
  );
}
