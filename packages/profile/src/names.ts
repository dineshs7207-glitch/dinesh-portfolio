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
