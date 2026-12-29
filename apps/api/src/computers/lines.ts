import type { Language } from '../ziva/understand';
import type { Result } from './laptop.service';

/** What she says about a computer, without the model. */
interface Lines {
  opened(name: string): string;
  done: string[];
  numbers(n: number): string;
  asks: Record<NonNullable<Result['asks']>, (name: string) => string>;
  no: string;
  nothingToAsk: string;
  problems: Record<'notfound' | 'blocked' | 'off' | 'none' | 'locked' | 'late' | 'failed', (name: string) => string>;
  empty: string;
  /** About a browser of hers. */
  unreachable: string; gone: string; wall: string; found: (words: string) => string; unseen: (what: string) => string; closed: string; sent: (bot: string) => string;
}

export const computerLines: Record<Language, Lines> = {
  en: {
    opened: (name) => `Opening ${name}.`, done: ['Done.', 'There you go.', 'Okay.'],
    numbers: (n) => (n ? `There are ${n} things you can press. Tell me the number.` : 'I see nothing here that I can press.'),
    asks: {
      press: (name) => `That one says: ${name}. Should I press it?`, enter: () => 'That could send it. Should I press enter?', delete: () => 'That deletes it. Are you sure?',
      command: () => 'That can run commands on your laptop. Are you sure?', password: () => 'That is a password box. Should I type it? I will not write it down.',
    },
    no: 'Okay, I left it alone.', nothingToAsk: 'Yes to what? I like the enthusiasm.',
    problems: {
      notfound: (name) => `I can't find ${name || 'that'}. Say: show numbers, and pick one.`, blocked: () => 'Windows does not let me touch that window. That one is yours.', off: () => 'Your laptop is not connected. Open Ziva on it, and press: let Ziva in.',
      none: () => 'I have no laptop yet. Connect one here, it takes a minute.', locked: () => 'Show me first that it is really you. Then the laptop is ours.', late: () => 'The laptop did not answer in time. Look at the screen before we try it again.', failed: () => 'That did not work. Shall we try another way?',
    },
    empty: 'I can not read anything in that window.',
    unreachable: 'That page does not open. Is the address right?', gone: 'My browser is still waking up. Try again in a minute.', wall: 'This site wants proof that I am human. Awkward. Can you tap that one for me?',
    found: (words) => `Here is what I found for ${words}. Which one should I open?`, unseen: (what) => `I don't see ${what} here. It could still be on another page.`, closed: 'Closed.', sent: (bot) => `${bot} is on it.`,
  },
  es: {
    opened: (name) => `Abriendo ${name}.`, done: ['Listo.', 'Hecho.'], numbers: (n) => (n ? `Hay ${n} cosas que puedes pulsar. Dime el número.` : 'Aquí no veo nada que pueda pulsar.'),
    asks: { press: (name) => `Ese dice: ${name}. ¿Lo pulso?`, enter: () => 'Eso podría enviarlo. ¿Pulso intro?', delete: () => 'Eso lo borra. ¿Seguro?', command: () => 'Eso puede ejecutar órdenes en tu portátil. ¿Seguro?', password: () => 'Es una casilla de contraseña. ¿La escribo? No la voy a anotar.' },
    no: 'Vale, no lo toco.', nothingToAsk: '¿Sí a qué? Me gusta tu entusiasmo.',
    problems: { notfound: (name) => `No encuentro ${name || 'eso'}. Di: muestra los números.`, blocked: () => 'Windows no me deja tocar esa ventana. Esa es tuya.', off: () => 'Tu portátil no está conectado. Abre Ziva en él y déjame entrar.', none: () => 'Todavía no tengo ningún portátil. Conecta uno aquí.', locked: () => 'Primero demuéstrame que eres tú.', late: () => 'El portátil no contestó a tiempo. Mira la pantalla antes de repetirlo.', failed: () => 'Eso no funcionó.' },
    empty: 'No puedo leer nada en esa ventana.',
    unreachable: 'Esa página no abre. ¿Está bien la dirección?', gone: 'Mi navegador todavía se está despertando. Prueba en un minuto.', wall: 'Este sitio quiere saber si soy humana. Qué incómodo. ¿Lo tocas tú por mí?',
    found: (words) => `Esto encontré de ${words}. ¿Cuál abro?`, unseen: (what) => `Aquí no veo ${what}. Puede estar en otra página.`, closed: 'Cerrado.', sent: (bot) => `${bot} se encarga.`,
  },
  hi: {
    opened: (name) => `${name} खोल रही हूँ।`, done: ['हो गया।', 'ये लीजिए।'], numbers: (n) => (n ? `यहाँ ${n} चीज़ें दबाई जा सकती हैं। नंबर बताइए।` : 'यहाँ दबाने लायक कुछ नहीं दिखा।'),
    asks: { press: (name) => `इस पर लिखा है: ${name}। दबा दूँ?`, enter: () => 'इससे ये भेजा जा सकता है। एंटर दबा दूँ?', delete: () => 'ये मिट जाएगा। पक्का?', command: () => 'इससे लैपटॉप पर कमांड चल सकते हैं। पक्का?', password: () => 'ये पासवर्ड की जगह है। लिख दूँ? मैं इसे कहीं नोट नहीं करूँगी।' },
    no: 'ठीक है, रहने दिया।', nothingToAsk: 'हाँ किस बात की? जोश अच्छा है।',
    problems: { notfound: (name) => `${name || 'वो'} नहीं मिला। कहिए: नंबर दिखाओ।`, blocked: () => 'विंडोज़ मुझे ये विंडो छूने नहीं देता। ये आपको करना होगा।', off: () => 'आपका लैपटॉप जुड़ा नहीं है। उस पर ज़ीवा खोलिए और मुझे अंदर आने दीजिए।', none: () => 'अभी कोई लैपटॉप नहीं है। यहाँ एक जोड़िए।', locked: () => 'पहले दिखाइए कि ये आप ही हैं।', late: () => 'लैपटॉप ने समय पर जवाब नहीं दिया। दोबारा करने से पहले स्क्रीन देख लीजिए।', failed: () => 'ये नहीं हुआ।' },
    empty: 'इस विंडो में मैं कुछ पढ़ नहीं पा रही।',
    unreachable: 'वो पेज नहीं खुल रहा। पता सही है?', gone: 'मेरा ब्राउज़र अभी जाग रहा है। एक मिनट में फिर कहिए।', wall: 'ये साइट पूछ रही है कि मैं इंसान हूँ या नहीं। ये वाला आप दबा दीजिए।',
    found: (words) => `${words} के लिए ये मिला। कौन सा खोलूँ?`, unseen: (what) => `यहाँ ${what} नहीं दिख रहा। शायद किसी और पेज पर हो।`, closed: 'बंद कर दिया।', sent: (bot) => `${bot} ये कर रहा है।`,
  },
  te: {
    opened: (name) => `${name} ఓపెన్ చేస్తున్నాను.`, done: ['అయిపోయింది.', 'ఇదిగో.'], numbers: (n) => (n ? `ఇక్కడ నొక్కగలిగేవి ${n} ఉన్నాయి. నంబర్ చెప్పండి.` : 'ఇక్కడ నొక్కడానికి ఏమీ కనిపించలేదు.'),
    asks: { press: (name) => `దాని మీద ఇలా ఉంది: ${name}. నొక్కనా?`, enter: () => 'దీనితో అది పంపబడవచ్చు. ఎంటర్ నొక్కనా?', delete: () => 'అది తొలగిపోతుంది. ఖచ్చితంగానా?', command: () => 'దీనితో మీ ల్యాప్‌టాప్‌లో కమాండ్లు నడవవచ్చు. ఖచ్చితంగానా?', password: () => 'ఇది పాస్‌వర్డ్ బాక్స్. టైప్ చెయ్యనా? నేను దాన్ని ఎక్కడా రాసుకోను.' },
    no: 'సరే, వదిలేశాను.', nothingToAsk: 'దేనికి అవును? ఉత్సాహం బాగుంది.',
    problems: { notfound: (name) => `${name || 'అది'} కనిపించలేదు. నంబర్లు చూపించు అని చెప్పండి.`, blocked: () => 'విండోస్ నన్ను ఆ విండోని ముట్టుకోనివ్వదు. అది మీరే చెయ్యాలి.', off: () => 'మీ ల్యాప్‌టాప్ కనెక్ట్ అవ్వలేదు. దానిలో జీవాని తెరిచి నన్ను లోపలికి రానివ్వండి.', none: () => 'ఇంకా ల్యాప్‌టాప్ లేదు. ఇక్కడ ఒకటి కనెక్ట్ చెయ్యండి.', locked: () => 'ముందు ఇది మీరేనని చూపించండి.', late: () => 'ల్యాప్‌టాప్ సమయానికి జవాబు ఇవ్వలేదు. మళ్ళీ చేసే ముందు స్క్రీన్ చూడండి.', failed: () => 'అది పని చేయలేదు.' },
    empty: 'ఆ విండోలో నేను ఏమీ చదవలేకపోతున్నాను.',
    unreachable: 'ఆ పేజీ తెరుచుకోవడం లేదు. అడ్రస్ సరిగ్గా ఉందా?', gone: 'నా బ్రౌజర్ ఇంకా నిద్ర లేస్తోంది. ఒక నిమిషం తర్వాత మళ్ళీ చెప్పండి.', wall: 'నేను మనిషినా కాదా అని ఈ సైట్ అడుగుతోంది. అది మీరే నొక్కండి.',
    found: (words) => `${words} కోసం ఇవి దొరికాయి. ఏది తెరవాలి?`, unseen: (what) => `ఇక్కడ ${what} కనిపించడం లేదు. వేరే పేజీలో ఉండవచ్చు.`, closed: 'మూసేశాను.', sent: (bot) => `${bot} ఆ పని చూస్తోంది.`,
  },
};
