import { isAboutPage, isQuestion, toJob } from '../src/computers/jobs';

const url = (text: string, there = false, place?: string) => {
  const job = toJob(text, there, place);
  return job && 'text' in job.act ? decodeURIComponent(job.act.text!) : undefined;
};

describe('jobs', () => {
  it('knows what near me means', () => {
    expect(url('What are the best Indian restaurants near me?', false, 'Dallas Texas')).toBe('https://www.google.com/search?q=best Indian restaurants near Dallas Texas');
    expect(url('show me some coffee shops nearby', false, 'Dallas')).toBe('https://www.google.com/search?q=coffee shops near Dallas');
    expect(url('biryani near me')).toBe('https://www.google.com/search?q=biryani near me');
    expect(url('నా దగ్గర బిర్యానీ', false, 'Hyderabad')).toContain('near Hyderabad');
  });
  it('sends the bot that was named, and only with an order', () => {
    expect(toJob('Mars, open github.com', false)).toEqual({ who: 'mars', act: { act: 'address', text: 'https://github.com' } });
    expect(toJob('ask Venus to search for flowers', false)).toMatchObject({ who: 'venus', act: { act: 'address' } });
    expect(toJob('Mars is red', false)).toBeUndefined();
    expect(toJob('Saturn, how are you', false)).toBeUndefined();
  });
  it('takes a job in two parts', () => {
    expect(toJob('go to the YouTube channel Marques Brownlee and tell me the latest video', false)).toMatchObject({ act: { act: 'address' }, then: 'tell me the latest video' });
    expect(url('go to the YouTube channel Marques Brownlee and tell me the latest video')).toContain('search_query=Marques Brownlee');
    expect(toJob('Mars, open github.com and see what is new', false)).toMatchObject({ who: 'mars', then: 'see what is new' });
    expect(toJob('tell me about cats and dogs', false)).toBeUndefined();
  });
  it('uses the laptop when that is said', () => {
    expect(toJob('open YouTube on my laptop', false)).toEqual({ act: { act: 'address', text: 'https://youtube.com' }, laptop: true });
  });
  it('leaves what is typed as it is', () => {
    expect(toJob('type hello and tell me about it near me', true)).toEqual({ act: { act: 'type', text: 'hello and tell me about it near me' } });
  });
  it('hears a question', () => {
    for (const text of ['Do they sell biryani?', 'does it have parking', 'how much is the dosa', 'బిర్యానీ ఉందా', 'क्या बिरयानी है']) expect(isQuestion(text)).toBe(true);
    for (const text of ['I had a bad day', 'thank you', 'you are funny']) expect(isQuestion(text)).toBe(false);
    expect(isAboutPage('do they sell biryani')).toBe(true);
    expect(isAboutPage('how are you')).toBe(false);
  });
});
