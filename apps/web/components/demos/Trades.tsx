'use client';
import { useEffect, useState } from 'react';

const FUNDS = ['US stocks', 'World stocks', 'Bonds'];
const LIMIT = 60; // most of the portfolio one fund may hold, in percent
const money = (n: number) => `$${n.toLocaleString('en-US')}`;
const STAGES = ['Checked', 'Cleared', 'Settled'];

export function Trades() {
  const [held, setHeld] = useState([40_000, 25_000, 20_000]);
  const [cash, setCash] = useState(15_000);
  const [fund, setFund] = useState(0);
  const [amount, setAmount] = useState(5_000);
  const [order, setOrder] = useState<{ fund: number; amount: number; stage: number } | null>(null);
  const [ledger, setLedger] = useState<string[]>([]);

  const total = held.reduce((a, b) => a + b, cash);
  const share = Math.round(((held[fund] + amount) / total) * 100);
  const checks: [string, boolean][] = [
    [`Enough cash: ${money(cash)} available`, amount <= cash],
    [`${FUNDS[fund]} would be ${share}% of the portfolio, limit ${LIMIT}%`, share <= LIMIT],
  ];
  const valid = checks.every(([, ok]) => ok);
  const busy = order !== null && order.stage < STAGES.length - 1;

  useEffect(() => {
    if (!order || !busy) return;
    const timer = setTimeout(() => {
      const stage = order.stage + 1;
      setOrder({ ...order, stage });
      if (stage < STAGES.length - 1) return;
      setHeld((now) => now.map((value, i) => (i === order.fund ? value + order.amount : value)));
      setCash((now) => now - order.amount);
      setLedger((now) => [`Bought ${money(order.amount)} of ${FUNDS[order.fund]}`, ...now].slice(0, 4));
    }, 1000);
    return () => clearTimeout(timer);
  }, [busy, order]);

  return (
    <div className="board">
      <ul className="bars" aria-label="Portfolio">
        {[...FUNDS, 'Cash'].map((name, i) => {
          const value = held[i] ?? cash;
          return <li key={name}><span>{name}</span><i style={{ width: `${(value / total) * 100}%` }} /><b>{money(value)}</b></li>;
        })}
      </ul>
      <div className="pick" role="group" aria-label="Fund">
        {FUNDS.map((name, i) => <button type="button" key={name} aria-pressed={i === fund} disabled={busy} onClick={() => { setFund(i); setOrder(null); }}><b>{name}</b></button>)}
      </div>
      <label className="slide">Buy <b>{money(amount)}</b>
        <input type="range" data-tour="amount" min={1000} max={30_000} step={1000} value={amount} disabled={busy} onChange={(event) => { setAmount(Number(event.target.value)); setOrder(null); }} />
      </label>
      {!order && <ul className="checks" data-tour="checks">{checks.map(([text, ok]) => <li key={text} data-ok={ok}>{text}</li>)}</ul>}
      {order && <ol className="track">{STAGES.map((name, i) => <li key={name} data-state={i <= order.stage ? 'done' : i === order.stage + 1 ? 'now' : 'next'}>{name}</li>)}</ol>}
      <div className="row">
        <button type="button" className="btn dark" data-tour="order" disabled={!valid || busy} onClick={() => setOrder({ fund, amount, stage: 0 })}>{busy ? 'Settling...' : valid ? 'Place order' : 'Order blocked'}</button>
      </div>
      {ledger.length > 0 && <ul className="ledger" data-tour="ledger" aria-label="Ledger" aria-live="polite">{ledger.map((line, i) => <li key={ledger.length - i}>{line}<span>matched</span></li>)}</ul>}
    </div>
  );
}
