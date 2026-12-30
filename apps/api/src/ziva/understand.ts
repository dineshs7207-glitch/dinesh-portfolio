export const languages = ['en', 'te', 'hi', 'es'] as const;
export type Language = (typeof languages)[number];
export const pages = ['city', 'overview', 'portfolio', 'visitors', 'security', 'office', 'vault', 'computers', 'ziva', 'site'] as const;
export type Page = (typeof pages)[number];

export type Order =
  | { do: 'open'; page: Page; place?: string }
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
  ['overview', 'overview|home page|dashboard|start page|today|inicio|హోమ్|होम|डैशबोर्ड'],
  ['site', 'my site|my website|the website|live site|mi sitio|mi página|నా సైట్|మై సైట్|मेरी साइट|मेरी वेबसाइट'],
  ['vault', 'vault|passwords?|contraseñas?|bóveda|పాస్‌వర్డ్|పాస్వర్డ్|వాల్ట్|पासवर्ड|वॉल्ट|तिजोरी'],
  ['office', 'office|the bots|bots|oficina|los bots|ఆఫీస్|ఆఫీసు|ऑफिस|ऑफ़िस|दफ़्तर'],
  ['computers', 'computers?( page)?|my laptop|laptop|the laptop|ordenador|port[aá]til|computadora|కంప్యూటర్|ల్యాప్‌టాప్|ల్యాప్టాప్|कंप्यूटर|लैपटॉप'],
  ['city', '(the |my |our )?(whole )?city|la ciudad|నగరం|సిటీ|शहर|सिटी'],
  ['ziva', 'your room|your page|your place|tu cuarto|tu página'],
];
/** Where one can go in the city, and what one can do there. */
const spots: [string, string][] = [
  ['planet', '(the |our |my )?(whole )?(planet|world)|el planeta|el mundo|ప్రపంచం|दुनिया|ग्रह'], ['helicopter', 'helicopter|chopper|helic[oó]ptero|హెలికాప్టర్|हेलीकॉप्टर|हेलिकॉप्टर'], ['airport', 'airport|hangar|my planes|aeropuerto|ఎయిర్‌పోర్ట్|విమానాశ్రయం|एयरपोर्ट|हवाई अड्डा'], ['plane', '(a |the |my )?(plane|jet|private jet|airplane)|avi[oó]n|విమానం|जहाज़|हवाई जहाज़|विमान'],
  ['garage', '(my |the )?garage|garaje|గ్యారేజ్|गैराज'], ['drive', '(a |the |my |for a )?(car|drive|sports car|suv|motorbike|bike)|coche|carro|కారు|गाड़ी|कार'], ['walk', '(for )?a walk|the street|street view|pasear|paseo|వాకింగ్|सैर|टहलने'], ['home', '(my )?(home|mansion|house)|casa|mansi[oó]n|నా ఇల్లు|ఇంటికి|मेरा घर|घर'],
  ['hq', '(the |my )?headquarters?|oficina central'], ['tokyo', 'tokyo|tokio|టోక్యో|टोक्यो'], ['hyderabad', 'hyderabad|charminar|హైదరాబాద్|చార్మినార్|हैदराबाद|चारमीनार'], ['india', 'india|taj mahal|ఇండియా|భారత్|इंडिया|भारत|ताज महल'], ['london', 'london|londres|లండన్|लंदन'], ['dubai', 'dubai|dub[aá]i|దుబాయ్|दुबई'],
  ['newyork', 'new york|nueva york|న్యూయార్క్|न्यूयॉर्क|न्यू यॉर्क'], ['singapore', 'singapore|singapur|సింగపూర్|सिंगापुर'], ['hongkong', 'hong kong|హాంకాంగ్|हांगकांग'], ['shanghai', 'shanghai|sh[aá]ngh[aá]i|షాంఘై|शंघाई'], ['seoul', 'seoul|se[uú]l|సియోల్|सियोल'], ['sanfrancisco', 'san francisco|golden gate|శాన్ ఫ్రాన్సిస్కో|सैन फ्रांसिस्को'],
  ['amsterdam', 'amsterdam|ఆమ్‌స్టర్‌డామ్|एम्स्टर्डम'], ['toronto', 'toronto|టొరంటో|टोरंटो'], ['sydney', 'sydney|s[ií]dney|సిడ్నీ|सिडनी'], ['berlin', 'berlin|berl[ií]n|బెర్లిన్|बर्लिन'], ['shenzhen', 'shenzhen|షెన్‌జెన్|शेनझेन'], ['barcelona', 'barcelona|బార్సిలోనా|बार्सिलोना'], ['wonders', '(the )?(world )?wonders( of the world)?|las maravillas|ప్రపంచ వింతలు|दुनिया के अजूबे|अजूबे'],
  ['dam', 'the dam|the lake|the hills|the mountains|la presa'], ['red-desert-canyon-with-river', 'grand canyon|gran ca[nñ][oó]n'], ['red-desert-mesa', 'monument valley|arizona'], ['desert-sand-dunes-landscape', 'death valley|valle de la muerte'],
];
/** These also go by a word of moving: "fly the helicopter", "take a walk". */
const MOVE = 'fly|drive|take|ride|walk|go for|get in|vuela|volar|conduce|conducir|vamos a|velli|chalo|le chalo|ले चलो|चलो|उड़ाओ|चलाओ|తీసుకెళ్ళు|వెళ్దాం|నడుపు';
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

  // A whole order about the city, and nothing else in it: "open Tokyo weather" is for the browser.
  const way = text.replace(/^(?:(?:please|can you|could you|let's|lets|let us|i want to|i wanna|ziva) )+/u, '');
  const spot = spots.find(([, words]) => new RegExp(`^(?:(?:${OPEN}|${MOVE})(?: to| on| for| a)?(?: the| my| a| el| la)? )(?:${words})(?: please| now| ziva| view| city)*$|^(?:${words})(?: ko| కి| కు| को)? (?:${OPEN}|${MOVE})$`, 'u').test(way))?.[0];
  if (spot) return { do: 'open', page: 'city', place: spot };
  const room = rooms.find(([, words]) => has(text, words))?.[0];
  if (room && (has(text, OPEN) || text.split(' ').length === 1)) return { do: 'open', page: room };
}
