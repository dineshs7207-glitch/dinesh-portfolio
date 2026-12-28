/** How a visitor may name a project, and how speech recognition tends to hear it. */
export const projectNames: [name: RegExp, id: string][] = [
  [/betw[eē]e?n ?us|\bcaf[eé](?![a-zé])|coffee (shop|site|website)/i, 'betwen-us'],
  [/\bvialto\b|\bvi?alt[ao]\b/i, 'vialto'],
  [/\bbetterment\b|better ?mint\b/i, 'betterment'],
  [/\bnew york\b|\bstate of ny\b|\bny (state|project)\b/i, 'state-of-ny'],
  [/\bhealth ?care\b|\b7 ?conserve\b|seven conserve/i, 'healthcare'],
  [/\bnex ?[oa]r+a\b|\bnext ?ora\b|\bcrm\b|\bc\.? ?r\.? ?m\b|sales app/i, 'nexora'],
  [/\bbal+[ao]m\b|\bfitness\b|\bwork ?out\b|\bgym app\b/i, 'balam'],
];
export const projectNamed = (text: string) => projectNames.find(([name]) => name.test(text))?.[1];

/** What a project is about. Only means the project together with a word like "project" or "app". */
const kinds: [kind: string, id: string][] = [
  ['coffee|restaurant|food', 'betwen-us'],
  ['ai|a\\.i|workflow|work flow|immigration|visa|relocation|tax(?:es)?|global mobility|mobility|paperwork|documents?', 'vialto'],
  ['trad(?:e|es|ing)|invest(?:ment|ments|ing)?|wealth|stocks?|settlement|investors?|bank(?:ing)?|advis[oe]rs?|financ(?:e|ial)', 'betterment'],
  ['payments?|government|state|treasury', 'state-of-ny'],
  ['medical|hospital|insurance|claims?|patients?|health', 'healthcare'],
  ['sales?|customers?|deals?|leads|invoic(?:e|es|ing)', 'nexora'],
  ['gym|exercises?|training|health and fitness', 'balam'],
];
const THING = '(?:projects?|apps?|application|website|web site|site|platform|system|tool|one|thing)';
const byKind = kinds.map(([kind, id]): [RegExp, string] => [new RegExp(`\\b(?:${kind})\\b(?: [a-z]+)? ${THING}\\b|\\b(?:project|app|website|site|one|something)(?: [a-z]+){0,4} (?:about|for|on|with) (?:the |a )?(?:${kind})\\b`, 'gi'), id]);
const byName = projectNames.map(([name, id]): [RegExp, string] => [new RegExp(name.source, 'gi'), id]);

/** The project somebody means in a longer sentence. When there are several, the last: "not that, the fitness one". */
export function projectMeant(text: string): string | undefined {
  let last = { at: -1, id: undefined as string | undefined };
  // A name says more than a kind does: "the healthcare claims project".
  for (const list of [byName, byKind]) {
    for (const [pattern, id] of list) for (const { index } of text.matchAll(pattern)) if (index > last.at) last = { at: index, id };
    if (last.id) return last.id;
  }
}
