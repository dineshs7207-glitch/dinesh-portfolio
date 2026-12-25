'use client';
import { useState } from 'react';

const MEMBERS = [
  { name: 'Rosa M.', active: true, note: 'Covered' },
  { name: 'Dev P.', active: true, note: 'Covered' },
  { name: 'Lena S.', active: false, note: 'Cover ended' },
];
const SERVICES = [
  { name: 'Check-up', needsApproval: false },
  { name: 'Knee MRI', needsApproval: true },
  { name: 'Physiotherapy', needsApproval: false },
];

export function Claims() {
  const [member, setMember] = useState(0);
  const [service, setService] = useState(1);
  const [approved, setApproved] = useState(false);
  const [sent, setSent] = useState(false);

  const { active, name } = MEMBERS[member];
  const { needsApproval, name: treatment } = SERVICES[service];
  const allowed = !needsApproval || approved;
  const change = (update: () => void) => () => { update(); setSent(false); };

  return (
    <div className="board">
      <h4>Member</h4>
      <div className="pick" role="group" aria-label="Member">
        {MEMBERS.map((m, i) => <button type="button" key={m.name} data-tour={`member-${i}`} aria-pressed={i === member} onClick={change(() => { setMember(i); setApproved(false); })}><b>{m.name}</b>{m.note}</button>)}
      </div>
      <h4>Service</h4>
      <div className="pick" role="group" aria-label="Service">
        {SERVICES.map((s, i) => <button type="button" key={s.name} aria-pressed={i === service} onClick={change(() => { setService(i); setApproved(false); })}><b>{s.name}</b>{s.needsApproval ? 'Needs approval first' : 'No approval needed'}</button>)}
      </div>
      <ul className="checks">
        <li data-ok={active}>{active ? `${name} is covered` : `Cover for ${name} has ended`}</li>
        <li data-ok={allowed}>{needsApproval ? (approved ? `${treatment} was approved` : `${treatment} has no approval yet`) : `${treatment} needs no approval`}</li>
      </ul>
      <div className="row">
        <button type="button" className="btn dark" data-tour="submit" onClick={() => setSent(true)}>Submit claim</button>
        {active && needsApproval && !approved && <button type="button" className="btn" data-tour="approval" onClick={change(() => setApproved(true))}>Request approval</button>}
      </div>
      <p className={active && allowed ? 'good' : 'bad'} role="status">
        {sent && (active && allowed ? 'Claim accepted. The provider has been told.' : `Claim returned: ${active ? 'request approval first' : 'the member is not covered'}. The provider has been told why.`)}
      </p>
    </div>
  );
}
