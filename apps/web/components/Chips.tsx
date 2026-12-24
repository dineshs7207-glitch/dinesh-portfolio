'use client';
import { suggestedQuestions } from '@portfolio/profile';
import { useStage } from './Stage';

export function Chips() {
  const { type } = useStage();
  return (
    <div className="chips">
      {suggestedQuestions.map((question) => <button key={question} type="button" onClick={() => type(question)}>{question}</button>)}
    </div>
  );
}
