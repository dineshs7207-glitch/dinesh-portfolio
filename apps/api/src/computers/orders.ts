import type { Act } from './laptop.service';

/** What can be said to a computer. Only these patterns do something, and no words on a screen ever get in here. */
export type Spoken = Act | { act: 'yes' } | { act: 'no' };

const SITES: Record<string, string> = {
  youtube: 'youtube.com', google: 'google.com', gmail: 'mail.google.com', 'google maps': 'maps.google.com', maps: 'maps.google.com', 'google drive': 'drive.google.com', 'google docs': 'docs.google.com', 'google calendar': 'calendar.google.com',
  github: 'github.com', linkedin: 'linkedin.com', facebook: 'facebook.com', instagram: 'instagram.com', twitter: 'x.com', reddit: 'reddit.com', amazon: 'amazon.com', ebay: 'ebay.com', netflix: 'netflix.com', wikipedia: 'wikipedia.org',
  chatgpt: 'chatgpt.com', claude: 'claude.ai', gemini: 'gemini.google.com', grok: 'grok.com', 'stack overflow': 'stackoverflow.com', whatsapp: 'web.whatsapp.com', 'hacker news': 'news.ycombinator.com', upwork: 'upwork.com', 'prime video': 'primevideo.com', hotstar: 'hotstar.com', swiggy: 'swiggy.com', zomato: 'zomato.com',
  యూట్యూబ్: 'youtube.com', గూగుల్: 'google.com', जीमेल: 'mail.google.com', यूट्यूब: 'youtube.com', गूगल: 'google.com', జీమెయిల్: 'mail.google.com',
};
const FIND: [RegExp, string][] = [
  [/^(youtube|యూట్యూబ్|यूट्यूब)$/, 'https://www.youtube.com/results?search_query='], [/^amazon$/, 'https://www.amazon.com/s?k='], [/^github$/, 'https://github.com/search?q='], [/^(google )?maps$/, 'https://www.google.com/maps/search/'], [/^wikipedia$/, 'https://en.wikipedia.org/w/index.php?search='], [/^gmail$/, 'https://mail.google.com/mail/u/0/#search/'],
];
const WEB = 'https://www.google.com/search?q=';
const search = (words: string, where = ''): Act => ({ act: 'address', text: (FIND.find(([name]) => name.test(where))?.[1] ?? WEB) + encodeURIComponent(words) });

const YES = /^(yes|yeah|yep|yup|sure|ok|okay|do it|go ahead|go on|confirm|please do|yes please|yes do it|yes go ahead|s[ií]|claro|hazlo|adelante|dale|avunu|sare|cheyyi|అవును|సరే|చెయ్యి|haan|haan karo|ha|kar do|theek hai|हाँ|हां|हाँ करो|कर दो|ठीक है)( ziva)?$/u;
const NO = /^(no|nope|nah|no thanks|don't|do not|don't do it|stop|cancel|never mind|nevermind|wait|leave it|no lo hagas|cancela|para|vaddu|vadhu|వద్దు|ఆపు|nahi|nahin|mat karo|ruko|नहीं|मत करो|रुको)( ziva)?$/u;
const NUMBERS: Record<string, number> = { one: 1, two: 2, to: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, first: 1, second: 2, third: 3, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5 };

const KEYS: [RegExp, Act][] = [
  [/^(press |hit )?(enter|return)( key)?$|^(submit|send) it$|^enter दबाओ$|^एंटर( दबाओ)?$|^ఎంటర్( నొక్కు)?$|^(presiona |pulsa )?(enter|intro)$/, { act: 'key', key: 'enter' }],
  [/^(press |hit )?(escape|esc)( key)?$/, { act: 'key', key: 'escape' }], [/^(press |hit )?tab( key)?$|^next field$/, { act: 'key', key: 'tab' }],
  [/^(press |hit )?(backspace|delete that letter)$/, { act: 'key', key: 'backspace' }], [/^(press |hit )?delete( key)?$/, { act: 'key', key: 'delete' }],
  [/^(press |hit )?(the )?space( bar| key)?$/, { act: 'key', key: 'space' }],
  [/^(select all|select everything)$/, { act: 'key', key: 'ctrl+a' }], [/^copy( that| this| it)?$/, { act: 'key', key: 'ctrl+c' }], [/^paste( that| this| it)?( here)?$/, { act: 'key', key: 'ctrl+v' }],
  [/^undo( that| it)?$/, { act: 'key', key: 'ctrl+z' }], [/^save( it| this| the file)?$/, { act: 'key', key: 'ctrl+s' }],
  [/^(go )?back$|^go back( a page| one page)?$|^atr[aá]s$|^regresa$|^पीछे( जाओ)?$|^peeche( jao)?$|^వెనక్కి( వెళ్ళు)?$|^venakki( vellu)?$/, { act: 'key', key: 'alt+left' }],
  [/^(go )?forward$|^go forward$/, { act: 'key', key: 'alt+right' }], [/^(refresh|reload)( the page| this page| it)?$/, { act: 'key', key: 'f5' }],
  [/^(open a |a )?new tab$/, { act: 'key', key: 'ctrl+t' }], [/^close (the |this )?tab$/, { act: 'key', key: 'ctrl+w' }], [/^(next|switch) tab$/, { act: 'key', key: 'ctrl+tab' }], [/^(previous|last) tab$/, { act: 'key', key: 'ctrl+shift+tab' }],
  [/^full ?screen$/, { act: 'key', key: 'f11' }], [/^(show|go to) (the |my )?desktop$|^minimi[sz]e everything$/, { act: 'key', key: 'win+d' }],
  [/^(volume up|louder|turn (it|the volume|the sound) up|sube el volumen|आवाज़ बढ़ाओ|awaaz badhao|సౌండ్ పెంచు|sound penchu)$/, { act: 'key', key: 'louder', amount: 5 }],
  [/^(volume down|quieter|turn (it|the volume|the sound) down|baja el volumen|आवाज़ कम करो|awaaz kam karo|సౌండ్ తగ్గించు|sound tagginchu)$/, { act: 'key', key: 'quieter', amount: 5 }],
  [/^(mute|unmute)( it| the sound| the laptop)?$/, { act: 'key', key: 'mute' }], [/^(play|pause|resume|continue)( it| the (music|video|song))?$|^stop the (music|video|song)$/, { act: 'key', key: 'play' }],
  [/^(next|skip)( the| this)? (song|track|video)$/, { act: 'key', key: 'next' }], [/^previous (song|track)$/, { act: 'key', key: 'previous' }],
  [/^minimi[sz]e( it| this| the window| this window)?$/, { act: 'minimize' }], [/^maximi[sz]e( it| this| the window| this window)?$/, { act: 'maximize' }], [/^close (it|this|the window|this window|this app|the app|the program)$/, { act: 'close' }],
  [/^(scroll |go |page )(down )?(to the (bottom|end))$/, { act: 'key', key: 'ctrl+end' }], [/^(scroll |go )(up |back )?(to the (top|start|beginning))$/, { act: 'key', key: 'ctrl+home' }],
  [/^(scroll|page)( down)?( more| again| a little| a bit| please)?$|^(desplaza |baja)( abajo| m[aá]s)?$|^नीचे( करो| स्क्रॉल करो| जाओ)?$|^neeche( karo| jao)?$|^కిందికి( స్క్రోల్ చెయ్యి)?$|^kindiki( scroll cheyyi)?$/, { act: 'scroll', amount: 6 }],
  [/^(scroll|page) up( more| again| a little| a bit| please)?$|^sube( m[aá]s)?$|^ऊपर( करो| स्क्रॉल करो| जाओ)?$|^upar( karo| jao)?$|^పైకి( స్క్రోల్ చెయ్యి)?$|^paiki( scroll cheyyi)?$/, { act: 'scroll', amount: -6 }],
  [/^(show |show me |give me )?(the )?numbers( again| please)?$|^what can (i|you) (click|press)( here)?$|^(muestra |muéstrame )?(los )?números$|^(नंबर|नम्बर)( दिखाओ)?$|^number(s)? dikhao$|^నంబర్లు( చూపించు)?$|^number(s)? chupinchu$/, { act: 'look' }],
  [/^(what does (this|it|the page|the screen) say|read (this|it|the page|the screen|this page|it to me|this to me)( to me| out loud)?|what('s| is) (on|this on) (my |the |this )?(screen|laptop|page)|sum up this page|summari[sz]e (this|it|the page|this page)|what is this about|qu[eé] dice( aqu[ií]| esto)?|l[eé]eme esto|इसमें क्या लिखा है|स्क्रीन पर क्या है|ye kya likha hai|దీనిలో ఏముంది|స్క్రీన్ మీద ఏముంది|deenilo emundi)$/, { act: 'read' }],
];

/** `there`: the owner is looking at the computers page, so short words are meant for the computer. */
export function toComputer(said: string, there: boolean): Spoken | undefined {
  const own = said.normalize('NFC').replace(/^(?:(?:hey|ok|okay) )?ziva[, ]+/iu, '').replace(/^(?:please|can you|could you|now|and|then) /iu, '').replace(/[.!?।]+$/u, '').replace(/,? please$/iu, '').trim();
  const text = own.toLowerCase().replace(/’/g, "'").replace(/[,!?¿¡;"“”]+/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!text || own.length > 1500) return;
  if (YES.test(text)) return { act: 'yes' };
  if (NO.test(text)) return { act: 'no' };

  // Typed the way it was said, with its capitals.
  const typed = there && /^(?:type|write|enter the words?|escribe|टाइप करो|लिखो|టైప్ చెయ్యి) (?:in |this |the words? )?([\s\S]{1,1500})$/iu.exec(own)?.[1];
  if (typed) return { act: 'type', text: typed };
  if (text.length > 160) return;

  const looked = /^(?:search|look|google|busca|buscar) (?:(?:on )?(youtube|amazon|github|(?:google )?maps|wikipedia|gmail|google|the web|the internet|online) )?(?:for |up )?(.+?)(?: (?:on|in|en) (youtube|amazon|github|(?:google )?maps|wikipedia|gmail|google|the web|the internet))?$/u.exec(text);
  if (looked && (/^(search|google|busca)/.test(text) || /^look (up|for)/.test(text) || looked[1] || looked[3])) return search(looked[2], looked[3] ?? looked[1]);
  const played = /^play (.+?)(?: (?:on|in) youtube)?$/u.exec(text)?.[1];
  if (played && !/^(it|that|this|the (music|video|song))$/.test(played)) return search(played, 'youtube');
  const native = /^(.+?) (?:ko )?(?:search karo|dhundo|dhoondo|सर्च करो|ढूंढो|ढूँढो|खोजो|వెతుకు|సెర్చ్ చెయ్యి|vethuku|search cheyyi)$/u.exec(text)?.[1];
  if (native) return search(native);

  if (there) {
    const act = KEYS.find(([pattern]) => pattern.test(text))?.[1];
    if (act) return act;
    const pick = /^(?:(?:click|press|tap|choose|select|open|hit)(?: on)? )?(?:number |the |número |नंबर |నంబర్ )?(\d{1,3}|\p{L}[\p{L}\p{M}]*)(?: (?:one|link|result|button))?$/u.exec(text);
    const n = pick && (Number(pick[1]) || NUMBERS[pick[1]]);
    if (n && (/\d/.test(text) || text.includes(' '))) return { act: 'click', n };
    const pressed = /^(?:(double)[- ]?|(right)[- ]?)?(?:click|press|tap|choose|select|hit|haz clic en|pulsa|toca)(?: on)? (?:the |el |la )?(.+?)(?: (?:button|link|tab|icon|menu|botón))?$/u.exec(text) ?? /^()()(.+?) (?:par click karo|dabao|पर क्लिक करो|दबाओ|నొక్కు|క్లిక్ చెయ్యి|nokku|click cheyyi)$/u.exec(text);
    if (pressed) return { act: pressed[1] ? 'double' : pressed[2] ? 'right' : 'click', text: pressed[3] };
    const other = (/^(?:switch|change|cambia)(?: back)? (?:to|a) (?:the |my )?(.+?)(?: window| app)?$/u.exec(text) ?? /^go(?: back)? to (?:the |my )?(.+?) (?:window|app)$/u.exec(text))?.[1];
    if (other && !SITES[other]) return { act: 'switch', text: other };
  }

  const opened = /^(?:open|launch|start|run|go to|bring up|abre|abrir|ve a)(?: up)? (.+)$/u.exec(text)?.[1] ?? /^(.+?) (?:kholo|khol do|open karo|खोलो|खोल दो|ओपन करो|open chey|open cheyyi|తెరువు|ఓపెన్ చెయ్యి|ఓపెన్)$/u.exec(text)?.[1];
  if (!opened) return;
  const both = /^(.+?) and (?:search|look) (?:for |up )?(.+)$/u.exec(opened);
  if (both && SITES[both[1]]) return search(both[2], both[1]);
  const name = opened.replace(/^(?:the |my |mi )/, '').replace(/ (?:website|site|page|app|application|program)$/, '');
  const site = SITES[name] ?? /^((?:[a-z0-9-]+(?:\.| dot ))+(?:com|org|net|edu|gov|io|ai|dev|app|in|co|me|tv|tech|es|uk|us))((?:\/\S*)?)$/.exec(name)?.slice(1).join('').replace(/ dot /g, '.');
  if (site) return { act: 'address', text: `https://${site}` };
  if (name.split(' ').length <= 5) return { act: 'open', text: name };
}
