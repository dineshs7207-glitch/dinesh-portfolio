import type { BotName } from '../office/bots';
import type { Language } from '../ziva/understand';

/** What is said around a meeting and the jobs, without the model. */
interface TeamLines {
  hello(name: string): string; ask: string; round: string; end(running: number): string; nobody: string;
  split(parts: { bot: string; task: string }[]): string; back: string; done: string; interrupted: string; wall: string; thin: string; bye: string; here: string; busy: string;
}
const list = (parts: string[], and: string) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} ${and} ${parts.at(-1)}`);

export const teamLines: Record<Language, TeamLines> = {
  en: {
    hello: (name) => `Everybody, sit down. The boss is here. ${name}, this is your team. First the news, one line each.`,
    ask: 'That is all the news. What do we work on, boss?', round: 'One line each, please.', nobody: 'That job needs a browser, and there is none here.',
    end: (n) => (n ? `Good meeting. ${n === 1 ? 'One job is' : `${n} jobs are`} still running, and I report back when they are done. Back to work, everybody.` : 'Good meeting. Back to work, everybody.'),
    split: (parts) => `Got it. ${list(parts.map(({ bot, task }) => `${bot} takes: ${task}`), 'and')}. I keep an eye on them, and report back.`,
    back: 'Boss, the team is back. Here is what they found.', done: 'That is everything. I am a little proud of them.', interrupted: 'I was interrupted before I was done. Please send me again.',
    wall: 'The website stopped me and wants a human. My browser is still open there, so you can have a look.', thin: 'I looked, but I found nothing I would trust.', bye: 'Okay! Back to my desk.', here: 'Here I am, boss.', busy: 'They are still working on it. I tell you as soon as they are back.',
  },
  te: {
    hello: (name) => `అందరూ కూర్చోండి. బాస్ వచ్చారు. ${name}, ఇదిగో మీ టీమ్. ముందు వార్తలు, ఒక్కొక్కరు ఒక్క మాట.`,
    ask: 'వార్తలు అంతే. ఈరోజు ఏం పని చేద్దాం బాస్?', round: 'ఒక్కొక్కరు ఒక్క మాట చెప్పండి.', nobody: 'ఆ పనికి బ్రౌజర్ కావాలి, కానీ ఇక్కడ లేదు.',
    end: (n) => (n ? `మీటింగ్ బాగుంది. ఇంకా ${n} పనులు జరుగుతున్నాయి. అయ్యాక నేను చెప్తాను. అందరూ పనిలోకి వెళ్ళండి.` : 'మీటింగ్ బాగుంది. అందరూ పనిలోకి వెళ్ళండి.'),
    split: (parts) => `సరే. ${parts.map(({ bot, task }) => `${bot}: ${task}`).join(', ')}. నేను చూసుకుంటాను, అయ్యాక చెప్తాను.`,
    back: 'బాస్, టీమ్ తిరిగి వచ్చింది. వాళ్ళు కనుక్కున్నది ఇదిగో.', done: 'అంతే. వాళ్ళని చూస్తే కొంచెం గర్వంగా ఉంది.', interrupted: 'పని మధ్యలో ఆగిపోయింది. మళ్ళీ పంపండి.',
    wall: 'ఆ వెబ్‌సైట్ నన్ను ఆపేసింది. నా బ్రౌజర్ తెరిచే ఉంది, మీరు చూడొచ్చు.', thin: 'వెతికాను, కానీ నమ్మదగినది ఏమీ దొరకలేదు.', bye: 'సరే! నా డెస్క్‌కి వెళ్తున్నాను.', here: 'ఇక్కడే ఉన్నాను బాస్.', busy: 'వాళ్ళు ఇంకా పని చేస్తున్నారు. అయ్యాక వెంటనే చెప్తాను.',
  },
  hi: {
    hello: (name) => `सब लोग बैठ जाओ। बॉस आ गए। ${name}, यह रही आपकी टीम। पहले ख़बरें, हर एक से एक बात।`,
    ask: 'ख़बरें बस इतनी हैं। आज क्या काम करें, बॉस?', round: 'हर कोई एक बात बताओ।', nobody: 'इस काम के लिए ब्राउज़र चाहिए, और यहाँ कोई नहीं है।',
    end: (n) => (n ? `अच्छी मीटिंग थी। ${n} काम अभी चल रहे हैं, पूरे होते ही बताऊँगी। सब काम पर लग जाओ।` : 'अच्छी मीटिंग थी। सब काम पर लग जाओ।'),
    split: (parts) => `ठीक है। ${parts.map(({ bot, task }) => `${bot}: ${task}`).join(', ')}। मैं नज़र रखूँगी, और पूरा होते ही बताऊँगी।`,
    back: 'बॉस, टीम वापस आ गई। यह रहा जो उन्हें मिला।', done: 'बस इतना ही। मुझे उन पर थोड़ा गर्व है।', interrupted: 'काम बीच में रुक गया। मुझे फिर से भेजिए।',
    wall: 'वेबसाइट ने मुझे रोक दिया। मेरा ब्राउज़र खुला है, आप देख सकते हैं।', thin: 'मैंने देखा, पर भरोसे लायक कुछ नहीं मिला।', bye: 'ठीक है! मैं अपनी डेस्क पर जाता हूँ।', here: 'मैं यहाँ हूँ, बॉस।', busy: 'वे अभी काम कर रहे हैं। पूरा होते ही बताऊँगी।',
  },
  es: {
    hello: (name) => `Todos a sentarse. ${name}, este es tu equipo. Primero las noticias, una frase cada uno.`,
    ask: 'Esas son las noticias. ¿En qué trabajamos hoy?', round: 'Una frase cada uno, por favor.', nobody: 'Para eso hace falta un navegador, y aquí no hay.',
    end: (n) => (n ? `Buena reunión. ${n === 1 ? 'Un trabajo sigue' : `${n} trabajos siguen`} en marcha, y te aviso cuando terminen. Todos a trabajar.` : 'Buena reunión. Todos a trabajar.'),
    split: (parts) => `Entendido. ${list(parts.map(({ bot, task }) => `${bot}: ${task}`), 'y')}. Los vigilo y te cuento.`,
    back: 'El equipo ha vuelto. Esto es lo que encontraron.', done: 'Eso es todo. Estoy un poco orgullosa de ellos.', interrupted: 'Me interrumpieron antes de terminar. Envíame otra vez.',
    wall: 'La página me paró y quiere un humano. Mi navegador sigue abierto, puedes mirar.', thin: 'Busqué, pero no encontré nada fiable.', bye: '¡Vale! Vuelvo a mi mesa.', here: 'Aquí estoy.', busy: 'Siguen trabajando. Te aviso en cuanto vuelvan.',
  },
};
/** How each of them turns up when it is called. */
export const hellos: Record<BotName, string> = {
  mercury: 'Here! I was already on my way.', earth: 'Hello, boss! I was just waving at somebody.', mars: 'Yes! What happened? Is something slow?', jupiter: 'At your service. Everything is in order.', venus: 'You called? Of course you did.',
  saturn: 'Here, boss. I counted the steps. Forty-two.', uranus: 'Who is asking? Oh, it is you. Come in.', neptune: 'Hm? Yes. I am awake. Mostly.', pluto: 'Me? You called me? I am ready!',
};
