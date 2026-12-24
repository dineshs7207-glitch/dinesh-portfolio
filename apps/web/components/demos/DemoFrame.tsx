'use client';
import type { Demo } from '@portfolio/profile';
import type { ComponentType } from 'react';
import { Cases } from './Cases';
import { Claims } from './Claims';
import { Payments } from './Payments';
import { Trades } from './Trades';

const DEMOS: Record<Demo['kind'], ComponentType> = { cases: Cases, trades: Trades, payments: Payments, claims: Claims };

export function DemoFrame({ demo }: { demo: Demo }) {
  const Working = DEMOS[demo.kind];
  return (
    <div className="demo">
      <p className="hint"><b>Try it.</b> {demo.hint}</p>
      <Working />
      <p className="fine">A small model I can show in public. The data is made up, and the real system belongs to the employer.</p>
    </div>
  );
}
