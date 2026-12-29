export const languages = ['en', 'te', 'hi', 'es'] as const;
export type Language = (typeof languages)[number];
export const pages = ['overview', 'portfolio', 'visitors', 'security', 'office', 'vault', 'computers', 'ziva', 'site'] as const;
export type Page = (typeof pages)[number];

export type Order =
  | { do: 'open'; page: Page }
  | { do: 'visits' }
  | { do: 'explain' }
  | { do: 'joke' }
  | { do: 'logo' }
  | { do: 'call'; name: string | null }
  | { do: 'speak'; language: Language }
  | { do: 'remember'; note: string }
  | { do: 'recall' }
  | { do: 'forget' }
  | { do: 'sleep' };

/** `\b` only knows Latin letters, so words are looked for between spaces. */
const has = (text: string, words: string) => new RegExp(`(^| )(${words})(?= |$)`, 'u').test(text);

const tongues: [Language, string][] = [
  ['te', 'telugu|telugulo|తెలుగు|తెలుగులో'], ['hi', 'hindi|हिंदी|हिन्दी'], ['es', 'spanish|español|espanol|castellano'], ['en', 'english|inglés|ingles|ఇంగ్లీష్|ఇంగ్లీషులో|अंग्रेज़ी|अंग्रेजी|इंग्लिश'],
];
const rooms: [Page, string][] = [
  ['visitors', 'visitors?|visits|visitor page|traffic|globe|visitantes|visitas|విజిటర్స్|సందర్శకులు|विज़िटर|विजिटर|विज़िटर्स|विजिटर्स|मेहमान'],
  ['security', 'security|passcode|passkeys?|seguridad|సెక్యూరిటీ|सिक्योरिटी|सुरक्षा'],
  ['portfolio', 'portfolio|editor|my projects|my experience|portafolio|పోర్ట్‌ఫోలియో|పోర్ట్ఫోలియో|पोर्टफोलियो'],
  ['overview', 'overview|home|home page|dashboard|start page|inicio|హోమ్|होम|डैशबोर्ड'],
  ['site', 'my site|my website|the website|live site|mi sitio|mi página|నా సైట్|మై సైట్|मेरी साइट|मेरी वेबसाइट'],
  ['vault', 'vault|passwords?|contraseñas?|bóveda|పాస్‌వర్డ్|పాస్వర్డ్|వాల్ట్|पासवर्ड|वॉल्ट|तिजोरी'],
  ['office', 'office|the bots|bots|oficina|los bots|ఆఫీస్|ఆఫీసు|ऑफिस|ऑफ़िस|दफ़्तर'],
  ['computers', 'computers?( page)?|my laptop|laptop|the laptop|ordenador|port[aá]til|computadora|కంప్యూటర్|ల్యాప్‌టాప్|ల్యాప్టాప్|कंप्यूटर|लैपटॉप'],
  ['ziva', 'your room|your page|your place|tu cuarto|tu página'],
];
const OPEN = 'open|show|show me|go|go to|take me|take me to|bring me|bring up|navigate|switch to|abre|abrir|abreme|ábreme|muestra|muéstrame|muestrame|llévame|llevame|ve a|open chey|open cheyyi|chupinchu|choopinchu|తెరువు|తెరవు|ఓపెన్|చూపించు|kholo|khol do|dikhao|dikha do|खोलो|खोल|दिखाओ|दिखा';
const NOT = "don't|dont|do not|never|no|not|why|how|mat|vaddu|వద్దు|मत|nahi|नहीं";

const NAMES: RegExp[] = [
  /^(?:from now on |now |ziva |please |okay |ok )*(?:you can |just )?call me (?:as |by )?(?:my )?(.{1,40}?)(?: from now on| please| okay| ok)*$/iu,
  /^(?:ziva )?(?:ll[aá]mame|dime) (.{1,40})$/iu,
  /^(?:ziva )?(?:nannu|నన్ను) (.{1,40}?) (?:ani |అని )?(?:pilu|piluvu|pilavu|పిలువు|పిలు|పిలవు)$/iu,
  /^(?:ziva )?(?:mujhe|मुझे) (.{1,40}?) (?:bulao|bolo|kaho|बुलाओ|बोलो|कहो)$/iu,
];
/** "Call me later" is not a name. */
const NO_NAME = /^(later|back|when|if|tomorrow|tonight|now|again|on|at|a |an |the |in |crazy|luego|que |cuando|algo|la |el )/iu;

const plain = (text: string) => text.normalize('NFC').toLowerCase().replace(/[.,!?¿¡;:"“”।]+/gu, ' ').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const calling = /^(?:(?:hey|hi|hello|ok|okay|oye|hola|arey|arre|ఏయ్|अरे) )?(?:ziva|zeva|siva|shiva|diva|జీవా|జివా|జీవ|जीवा|ज़ीवा|ज़िवा) /iu;

/**
 * The orders she carries out herself, without asking the model: they work at once, always, and only do what is written
 * here. Everything else is conversation, and conversation can't do anything.
 */
export function understand(said: string): Order | undefined {
  const own = said.normalize('NFC').replace(/[.!?।]+$/u, '').trim();
  const text = plain(said).replace(calling, '');
  if (!text || text.length > 300) return;

  const note = /^(?:ziva,? |please |hey ziva,? )*(?:remember|note down|make a note|don't forget|recuerda|gurtu pettuko|గుర్తుపెట్టుకో|याद रखना|याद रखो|yaad rakhna|yaad rakho)(?: that| this| to| que| कि| ki)?[:,]? (.{3,200})$/iu.exec(own)?.[1];
  if (note && !/^(me|when|the time|how|what|who)\b/i.test(note)) return { do: 'remember', note: note.trim() };
  if (text.length > 90) return;
  if (/^(what do you|do you|tell me what you) remember( about me)?$|^what did i (tell|ask) you to remember$|^qu[eé] recuerdas$|^(tumhe|tujhe)? ?kya yaad hai$|^तुम्हें क्या याद है$|^నీకు ఏం గుర్తుంది$/u.test(text)) return { do: 'recall' };
  if (/^(please )?forget (everything|all of it|all your notes|what i told you)$|^olvida todo$|^sab bhool jao$|^सब भूल जाओ$|^అన్నీ మర్చిపో$/u.test(text)) return { do: 'forget' };
  if (/^(please )?(go to sleep|sleep now|good night|goodnight|stop listening|that's all|that is all|that's it for (now|today)|bye|goodbye|bye bye|see you( later)?|buenas noches|ad[ií]os|du[eé]rmete|paduko|పడుకో|శుభరాత్రి|గుడ్ నైట్|so jao|सो जाओ|शुभ रात्रि|गुड नाइट)( ziva| now| for now| dear)*$/u.test(text)) return { do: 'sleep' };

  for (const pattern of NAMES) {
    const name = pattern.exec(own.replace(/,/g, ' ').replace(/\s+/g, ' ').replace(calling, ''))?.[1]?.trim();
    if (!name || NO_NAME.test(name) || name.split(' ').length > 3) continue;
    return { do: 'call', name: /^((real |first |own )?name|by name|with my name|with name|por mi nombre|mi nombre|naa peruto|నా పేరుతో|नाम से)$/iu.test(name) ? null : name.replace(/^./u, (letter) => letter.toUpperCase()) };
  }
  if (/^call me (by|with|using) (my )?(own |real |first )?name$/u.test(text)) return { do: 'call', name: null };

  if (/^(who|how many( people| visitors| visits)?|(did|has|is) any(one|body)|any(one|body)?|any new) .*(visit(ed|s|ors?)?|came|come|been|looked|here|on my (web)?site|on the (web)?site)\b/u.test(text) && !/ (yesterday|last (month|year)|why|from (?!where)\p{L}+)/u.test(text)) return { do: 'visits' };
  if (/^(cu[aá]nt[oa]s|qui[eé]n(es)?) .*(visit|vin|entr)|ఎవరు వచ్చారు|ఎంతమంది వచ్చారు|evaru vach|entha ?mandi vach|kitne log aa|kaun aaya|कितने लोग आए|कौन आया/u.test(text)) return { do: 'visits' };
  if (/^(please )?((can|could) you )?(tell|give|say)( me)? (a|another|one more|one|some)( \w+)? jokes?( please)?$|^(another|one more|a)( joke)( please)?$|^make me laugh$|^(cu[eé]ntame|dime) (un|otro) chiste$|^(ek |ek aur )?(joke|chutkula) (sunao|suna do|batao)$|^(एक |एक और )?(चुटकुला|जोक) (सुनाओ|सुना दो|बताओ)$|^(ఒక |ఇంకో |ఇంకొక )?జోక్ (చెప్పు|చెప్పవా|చెప్పండి)$|^(oka |inko )?joke cheppu$/u.test(text)) return { do: 'joke' };
  if (/^(?:please |can you )?(?:show|show me|turn into|become|make|display|mu[eé]strame|ense[nñ]a|dikhao)(?: me)? (?:my|the|our|mi|mera)? ?logo(?: please| in hologram| as a hologram)?$|^(?:mera |मेरा |నా |naa )?(?:logo|लोगो|లోగో) (?:dikhao|दिखाओ|chupinchu|చూపించు)$|^my logo$/u.test(text)) return { do: 'logo' };
  if (has(text, NOT)) return;
  if (/^(please )?((explain|describe) (this|the|me this) (page|screen)|what (is|can i do on|can i do with|can i do) (this|the|here|this page|on this page)( page| screen)?( here| for)?|what does this page do|qu[eé] (es esta p[aá]gina|puedo hacer aqu[ií])|expl[ií]came esta p[aá]gina|ye page kya hai|ये पेज क्या है|ఈ పేజీ ఏంటి|ee page enti)$/u.test(text)) return { do: 'explain' };
  const tongue = tongues.find(([, words]) => has(text, words))?.[0];
  if (tongue && (has(text, 'speak|talk|switch|change|reply|answer|habla|háblame|hablame|responde|matladu|maatlaadu|మాట్లాడు|bolo|baat karo|बोलो|बात करो|बात') || text.split(' ').length <= 2)) return { do: 'speak', language: tongue };

  const room = rooms.find(([, words]) => has(text, words))?.[0];
  if (room && (has(text, OPEN) || text.split(' ').length === 1)) return { do: 'open', page: room };
}
