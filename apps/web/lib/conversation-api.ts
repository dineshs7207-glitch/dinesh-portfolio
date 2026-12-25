export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

type AnswerEvent =
  | { type: 'delta'; text: string; say?: string; about?: string }
  | { type: 'done'; source: 'ai' | 'cache' | 'prepared' }
  | { type: 'error'; message: string };

/** A sentence he has just thought of, where to hear it, and what it is about. */
export interface Line {
  text: string;
  sound: string;
  about?: string;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function call(path: string, init?: RequestInit) {
  const response = await fetch(`/api/interviews${path}`, { ...init, headers: { 'content-type': 'application/json' } });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = typeof body?.message === 'string' ? body.message : 'Something went wrong. Please ask me again.';
    throw new ApiError(response.status, message);
  }
  return response;
}

export const startInterview = async (): Promise<string> => (await (await call('', { method: 'POST' })).json()).id;

export const loadInterview = async (id: string): Promise<Message[]> => (await (await call(`/${id}`)).json()).messages;

/** Calls onText with the whole answer so far each time more of it arrives. Resolves with the finished answer. */
export async function askQuestion(id: string, text: string, signal: AbortSignal, onText: (answer: string, line?: Line) => void, asked: { spoken: boolean; viewing?: string; heard?: string[]; last?: string }) {
  const response = await call(`/${id}/questions`, { method: 'POST', body: JSON.stringify({ text, ...asked }), signal });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let answer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new Error('I lost the connection for a moment. Please ask me again.');
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop()!;
    for (const line of lines) {
      const event = JSON.parse(line) as AnswerEvent;
      if (event.type === 'error') throw new Error(event.message);
      if (event.type === 'done') return answer;
      answer += event.text;
      onText(answer, event.say ? { text: event.text.trim(), sound: `/api/interviews/speech/${event.say}`, about: event.about } : undefined);
    }
  }
}
