import { calledIn, wantsMeeting } from '@portfolio/profile';
import { assign, partsOf, searchFor, teamOrder } from '../src/team/orders';

describe('being called', () => {
  it.each([
    ['Ziva', ['ziva'], ''], ['Hey Ziva.', ['ziva'], ''], ['hey jiva open the visitors page', ['ziva'], 'open the visitors page'], ['Siva, are you there?', ['ziva'], 'are you there?'], ['जीवा', ['ziva'], ''], ['హాయ్ జీవా', ['ziva'], ''],
    ['Mars', ['mars'], ''], ['Mars, how fast is my site?', ['mars'], 'how fast is my site?'], ['ok venus what do people like', ['venus'], 'what do people like'], ['call Saturn', ['saturn'], ''],
    ['ask Earth how many people came', ['earth'], 'how many people came'], ['tell Pluto to forget my notes', ['pluto'], 'forget my notes'], ['I want to talk to Neptune', ['neptune'], ''],
    ['Mars and Venus, come here', ['mars', 'venus'], 'come here'], ['Good job, Jupiter!', ['jupiter'], 'Good job'], ['are you there Uranus', ['uranus'], 'are you there'], ['मार्स', ['mars'], ''], ['Thank you Mercury', ['mercury'], 'Thank you'],
  ])('%s', (said, who, rest) => expect(calledIn(said)).toEqual({ who, rest }));
  it.each(['Mars is red', "Venus's surface is hot", 'I like Mars', 'Mars rover pictures', 'open the visitors page', 'the marsh is wet', 'marshmallows are good', ''])('nobody: %s', (said) => expect(calledIn(said)).toBeUndefined());

  it.each(['call a meeting', "Ziva, let's have a team meeting", 'Team meeting', 'Everyone, assemble!', 'hey ziva start the meeting now', 'gather the team', 'meeting time', 'मीटिंग बुलाओ', 'reunión de equipo'])('a meeting: %s', (said) => expect(wantsMeeting(said)).toBe(true));
  it.each(['I have a meeting tomorrow', 'the meeting was boring', 'call my mother', 'how do I book a meeting'])('no meeting: %s', (said) => expect(wantsMeeting(said)).toBe(false));
});

describe('the team', () => {
  it('knows what is meant for all of them', () => {
    expect(teamOrder('team, find cheap flights to Vegas and check my site speed', false)).toEqual({ do: 'split', tasks: ['find cheap flights to Vegas', 'check my site speed'] });
    expect(teamOrder('Ziva, ask the team to compare the iPhone and the Pixel', false)).toEqual({ do: 'split', tasks: ['compare the iPhone and the Pixel'] });
    expect(teamOrder('find cheap flights to Vegas', false)).toBeUndefined();
    expect(teamOrder('find cheap flights to Vegas', true)).toMatchObject({ do: 'split' });
    expect(teamOrder('everyone, how are you?', false)).toEqual({ do: 'round' });
    expect(teamOrder('should I change my portfolio', true)).toBeUndefined();
    expect(teamOrder('that’s all, thank you', true)).toEqual({ do: 'end' });
    expect(teamOrder('Okay, that’s all', true)).toEqual({ do: 'end' });
    expect(teamOrder("that's all", false)).toBeUndefined();
    expect(teamOrder('thank you everyone', true)).toEqual({ do: 'end' });
  });
  it('takes work apart, but not in the middle of a thought', () => {
    expect(partsOf('find hotels in Vegas, cheap flights, and check my site.')).toEqual(['find hotels in Vegas', 'find cheap flights', 'check my site']);
    expect(partsOf('Mars to find a laptop bag and Venus to find a desk')).toEqual(['Mars to find a laptop bag', 'Venus to find a desk']);
  });
  it('gives everybody what is their own, and nobody two things without need', () => {
    expect(assign(['check my site speed', 'count my visitors', 'find a hotel', 'find a flight'])).toEqual([
      { bot: 'mars', task: 'check my site speed', web: false }, { bot: 'earth', task: 'count my visitors', web: false }, { bot: 'venus', task: 'find a hotel', web: true }, { bot: 'pluto', task: 'find a flight', web: true },
    ]);
    expect(assign(['Mars to find a laptop bag'])).toEqual([{ bot: 'mars', task: 'find a laptop bag', web: true }]);
    expect(searchFor('find me the best biryani in Dallas')).toBe('the best biryani in Dallas');
  });
});
