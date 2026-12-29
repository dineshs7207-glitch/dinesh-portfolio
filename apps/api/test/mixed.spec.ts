import { headlineNumbers, mixed, numbersToShow, projects } from '@portfolio/profile';

describe('what the home page shows changes with every visit', () => {
  it('mixes the same way for the same seed, and loses nothing', () => {
    expect(mixed(projects, 0)).toEqual(projects);
    expect(mixed(projects, 42)).toEqual(mixed(projects, 42));
    expect(new Set(mixed(projects, 42))).toEqual(new Set(projects));
  });

  it('gives every project its turn among the first three', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, seed) => mixed(projects, seed + 1).slice(0, 3)).flat());
    expect(seen.size).toBe(projects.length);
  });

  it('has more numbers than fit, each only once', () => {
    expect(numbersToShow.slice(0, headlineNumbers.length)).toEqual(headlineNumbers);
    expect(numbersToShow.length).toBeGreaterThan(6);
    expect(new Set(numbersToShow.map(([value]) => value)).size).toBe(numbersToShow.length);
  });
});
