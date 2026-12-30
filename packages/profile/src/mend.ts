/**
 * People have accents, speech recognition guesses, and typing slips: "phitness", "kafe projekt", "iskroll down". Words
 * that sound like, or are nearly, something he knows become that word. Ordinary English words are left alone.
 */
const WORDS = `scroll down project projects portfolio website screenshots screenshot resume contact education experience skills skill
certificates certification certifications explain question questions fitness workout exercise balam betterment vialto nexora healthcare cafe coffee between
conserve government payments treasury trading investment medical insurance immigration workflow continue previous another
navigate bottom faster slower everything entire through section github angular react typescript javascript kubernetes docker
postgres redis kafka azure mongodb microservices architecture database youtube video videos shorts channel subscribe city town map`.split(/\s+/);

/** What it is often heard as, when that is more than one word or another real word. */
const HEARD: [RegExp, string][] = [
  [/\b(?:between|betwin|betwen|bitween|btween|bit ?ween|betwen|but we) ?(?:us|as|ass|bus|house|is)\b(?=$| (?:project|cafe|site|website|page|please|app|one))/gi, 'between us'],
  [/\b(?:ca ?fe|kaf+e+|caf+a?y|kaf+a?y|kef+e|caf+ee|coffey|cofe+|kofe+|café|calf a|cap ?hey|cafeteria)\b/gi, 'cafe'],
  [/\b(?:bala ?m|ball? ?um|bal+o+m|bel+am|bal+an|bol+am|balaam|bala mm?|ba lamb?|be lamb|balloon|bollom|valam|walam)\b(?= ?(?:$|project|app|fitness|one|please|page|website))/gi, 'balam'],
  [/\b(?:fit ?nes+|feet ?nes+|fit ness|fit nest|fitness's|witness|phitnes+|pitness)\b(?= (?:project|app|one|website|application|page))/gi, 'fitness'],
  [/\b(?:v[iy]+ ?alto|v[iy]+ ?al+[dt]o+|wi ?alto|we ?alto|fi ?alto|bi ?alto|be alto|the alto|rialto|violet ?o|vault ?o|vil[ei]to|viletto|vile ?toe?|violetto|vee alto|via ?lto|via alto|palo alto|v alto)\b/gi, 'vialto'],
  [/\b(?:better ?men(?:t|d)?|better mint|bet(?:t)?er ?meant|bitterment|butterment|bettermen)\b(?=$| (?:project|platform|one|app|please|page))/gi, 'betterment'],
  [/\b(?:nex+ ?[aou]r+[ao]h?|nec?k?s? aura|nex aura|next (?:aura|or a|ora|era|sora|ura)|nexus ora|neck sora|nix ?ora|lexora|mexora|nexor|nexara)\b/gi, 'nexora'],
  [/\b(?:see|sea|c) ?(?:are|r|our) ?(?:em|m|am)\b|\bcr ?m\b/gi, 'crm'],
  [/\b(?:hel?th?|health|held|hell|hail) ?(?:care|kare|car|core|scare)\b/gi, 'healthcare'],
  [/\b(?:work|walk|vork|verk) ?(?:out|oud|owt)\b(?= (?:app|project|one|website))/gi, 'workout'],
  [/\b(?:new|nu|knew) ?(?:york|yark|yolk|yorke|yog)\b/gi, 'new york'],
  [/\b(?:pro ?ject?|pra ?ject|progect|prodject|projekt|projet|prozect|prajekt|pro check|protect|product|prospect|broject)\b(?=$| (?:page|please|now|also))/gi, 'project'],
  [/\b(?:(?:is|e|i|es|us) ?)?(?:s[ck]rol+|s[ck]rowl|school|skull|scrawl|stroll|crawl|scroll|squirrel|skoal|e?screw|control|troll) (?:the page )?(down|town|dawn|don|up|app|done|dow|bown|town|doun)\b(?! (?:the road|syndrome))/gi, 'scroll $1'],
  [/\bscroll (?:town|dawn|don|done|dow|bown|doun)\b/gi, 'scroll down'],
  [/\bscroll app\b/gi, 'scroll up'],
  [/\b(?:go|move) (?:town|dawn|don|dow)\b/gi, 'go down'],
  [/^(\W*(?:(?:oh|ok|okay|no|hey|please)\W+)*)(?:is?t?op|es?top|ishtop|shtop|stap|stopp|stoop|stop it|shop|top)(?= (?:here|there|it|now|right|please|scrolling)\b|\W*$)/gi, '$1stop'],
  [/^(\W*(?:(?:oh|ok|okay|no|hey|please)\W+)*)(?:weight|wade|vait|vet|bait|wet|wit|wheat|waite|white|await)(?= (?:here|there|a|for|please|wait|now)\b|\W*$)/gi, '$1wait'],
  [/\b(?:hear|hair|hare)\b(?=\W*$)/gi, 'here'],
  [/\b(?:open|alpen|open up|oben|opun|opan|oppen|opn|hopen|upon) (?=(?:the |your |my )?(?:\w+ )?(?:project|app|website|cafe|fitness|resume|balam|vialto|nexora|crm|betterment|healthcare)\b)/gi, 'open '],
  [/\b(?:navi ?gate|navigat|novigate|navigade|negative) (?:to|too|two|2)\b/gi, 'navigate to'],
  [/\b(?:tek|tech|teak|tag|deck|check) me (?:to|too|two)\b/gi, 'take me to'],
  [/\b(take me|go|back|navigate|move|jump|scroll) (?:too|two|2|tu|do)\b/gi, '$1 to'],
  [/\b(?:sho|shoe|so|shaw|chow|sow) me\b/gi, 'show me'],
  [/\b(?:wo?nt|vant|vont|wanna|wanted|won) to (?:see|sea|c|shi|si|she)\b/gi, 'want to see'],
  [/\b(?:view|vew|viu|wew) (?=(?:the |your |all |all the )?(?:cafe|fitness|project|projects|healthcare)\b)/gi, 'view '],
  [/\b(?:nex|neks|necks|nest|text|nikst|naxt|nixt) (project|page|one|step|card)\b/gi, 'next $1'],
  [/\b(?:previ[ou]+s|prewious|precious|pervious|privious|previews|priyas) (project|page|one|card)\b/gi, 'previous $1'],
  [/\b(?:go|gou|goo) (?:back|bak|beck|bag|bach|pack|black)\b/gi, 'go back'],
  [/\b(?:skil+s?|skeel+s?|is ?kills|schools|scales) section\b/gi, 'skills section'],
  [/\b(my|your|the|to) (?:skeels?|skils?|iskills?|eskills?|kills)\b/gi, '$1 skills'],
  [/\b(?:walk|work|wok|vok|vork) me (?:through|threw|thru|to|true|tru)\b/gi, 'walk me through'],
  [/\b(?:eggs?|x|ex|axe|hex) ?s?(?:perien[cs]e?|pirience|peerience|periance|perions|peer ?ience|experience)\b/gi, 'experience'],
  [/\b(?:edu|ad|at|et|head) ?(?:you|u|jew|ju)? ?(?:caisson|cation|kation|kesan|caution|cashin)\b/gi, 'education'],
  [/\b(?:sir|sur|sar|ser|shirt|cert|satis?) ?(?:tif\w*|if i ?c\w*|ificat\w*)(?: ?(?:cates?|cats?|kits?|cations?))?\b/gi, 'certificates'],
  [/\b(?:tech|tek|tack|deck) (?:stag|stuck|stake|stake|steak|stacked|stock|tack)\b/gi, 'tech stack'],
  [/\bhole (?=project|thing|story|site|website)/gi, 'whole '],
  [/\b(?:hang|hung|hank) (?:up|app|of)\b/gi, 'hang up'],
];

/** How a word sounds, roughly: the letters accents mix up are the same letter, and vowels hardly count. */
function sound(word: string) {
  return word
    .toLowerCase()
    .replace(/^[ie](?=s[^aeiouy])/, '') // "iskroll", "eskill"
    .replace(/ph/g, 'f').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c(?!h)/g, 'k').replace(/x/g, 'ks')
    .replace(/th|dh/g, 't').replace(/sh|z|ch/g, 's').replace(/w/g, 'v').replace(/gh?/g, 'g').replace(/tion|sion/g, 'sn').replace(/d\b/g, 't')
    .replace(/^[aeiouy]+/, 'a').replace(/(?!^)[aeiouyh]+/g, '').replace(/(.)\1+/g, '$1');
}
export function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const known = new Set(WORDS);
const heard = WORDS.map((word) => ({ word, sound: sound(word) }));
/** Ordinary words that come close to one of his. Found with a list of the 10,000 most used English words and their forms. */
const LEAVE = new Set(`addiction angler architectural architectures assurance assure assurer betweens blame bloom bottoms caution cautions
certificate certificated coffees contacted contacts contain continued continuer continues contract cuisines databased
databases decor duration easter educational educations enter enterer entires entry equation exercised exerciser
exercises experienced experiencer experiences expertise explains fasters fifteens flower foster fosterer governmental
governments grading immigrations instance insurancer insurances inter intro investments kills lower master medically
medicals medication migration navigated navigator observe parents paster patents patients payment postages postered
posters precious previews previously products prospects protect protects protests proves questing questioned questioner
radios radius reach reads reduce reduces reduction rejects resumed resumer resumes rides roads scale scales shower
silver slaver sleever sloper solver still stills taster thirding thorough though threading tracer tracing tradings
trasher treasure treasured treasurer treasures valid vault waster wealth witness worked workflows`.split(/\s+/));

export function mendWord(word: string): string {
  const plain = word.toLowerCase();
  if (plain.length < 5 || known.has(plain) || LEAVE.has(plain) || /[^a-z]/.test(plain)) return word;
  const like = sound(plain);
  let best = '';
  let score = Infinity;
  for (const { word: his, sound: hisSound } of heard) {
    const far = apart(plain, his);
    const near = far <= (his.length >= 8 ? 2 : 1) || (like === hisSound && like.length > 1 && far <= Math.ceil(his.length * 0.45));
    if (near && his.length > 3 && far < score) [best, score] = [his, far];
  }
  return best || word;
}

export function mend(text: string): string {
  let mended = text.replace(/[A-Za-z]+/g, mendWord);
  for (const [pattern, right] of HEARD) mended = mended.replace(pattern, right);
  return mended;
}
