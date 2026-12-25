/**
 * What he says while he is still thinking, as anybody would. None of them gives anything away: the answer that follows
 * may turn out to be a yes or a no. They are spelled the way the voice should say them.
 */
export const thinking = {
  hello: ['Hey!', 'Oh, hey.', 'Hi there!', 'Oh, hello.'],
  /** "How", "why" and "tell me about". */
  story: ['Yeah, so, um.', 'Hmm, okay, so.', 'Umm, let me think.', 'Oh, right, so.', 'Hmm, good question.', 'Ah, okay, so.', 'Ooh, I like that one.', 'Well, um.', 'Hmm, where do I start.', 'Right, so, uh.'],
  /** Questions with a short answer. */
  check: ['Umm, let me see.', 'Hmm.', 'Uh, so.', 'Hmm, let me think.', 'Ooh, um.', 'Well, uh.', 'Um, okay.', 'Hmm, so.'],
  /** Still nothing after the first one. */
  more: ['How do I put this.', 'Let me think about that for a second.', 'I want to get this right.', 'Just thinking how to say it.', 'Hang on, it is on the tip of my tongue.', 'Bear with me for a moment.', 'Okay, almost there.'],
  /** In the middle of an answer. */
  pause: ['Umm.', 'Uh.', 'Hmm.', 'And, um.', 'So, uh.'],
} satisfies Record<string, string[]>;

export type Thinking = keyof typeof thinking;

export function thinkingFor(question: string): Thinking {
  if (/^\W*(hi|hey|hello|good (morning|afternoon|evening)|how are you|how('s| is) it going)\b/i.test(question) && question.split(/\s+/).length <= 8) return 'hello';
  if (/^\W*(and |so |but |okay |then )*(do|does|did|have|has|are|is|was|were|can|could|would|which|where|when|who|how (many|long|much))\b/i.test(question) && !/\b(tell|explain|describe|walk)\b/i.test(question)) return 'check';
  return 'story';
}
