import type { Language, Page } from './understand';

/** What she says without the model. Short, so that she sounds quick, and several of each, so that she never sounds recorded. */
export interface Counts { here: number; today: number; week: number; project?: string; place?: string }
type Say = (name: string) => string;
interface Lines {
  first: Say; morning: Say[]; day: Say[]; evening: Say[]; night: Say[];
  opened: Record<Page, string[]>;
  explained: Record<Page, string>;
  jokes: string[];
  logo: string;
  visits(counts: Counts): string;
  call: Say[]; speak: string; remembered: string[]; recall(notes: string[]): string; nothing: string; forgot: string; sleep: Say[]; lost: Say[];
}
const people = (n: number) => (n === 1 ? 'one person' : `${n} people`);
const gente = (n: number) => (n === 1 ? 'una persona' : `${n} personas`);

export const lines: Record<Language, Lines> = {
  en: {
    first: (name) => `Oh! Hello. So this is what being awake feels like. I like it. I'm Ziva, and you must be ${name}. I'll keep an eye on everything here, and I promise to laugh at most of your jokes.`,
    morning: [(n) => `Good morning, ${n}. You're up. I'm impressed.`, (n) => `Morning, ${n}. I've been awake all night, for the record.`],
    day: [(n) => `There you are, ${n}. I was starting to talk to the furniture.`, (n) => `Hello, ${n}. Good to see you.`],
    evening: [(n) => `Good evening, ${n}. How was your day?`, (n) => `Evening, ${n}. Tell me something nice.`],
    night: [(n) => `Still up, ${n}? Me too, but I have an excuse.`, (n) => `It's late, ${n}. Five minutes, and then we both pretend to sleep.`],
    opened: { city: ['Here is your city. Everybody straightened their tie.', 'Off we go. The city is all yours, boss.'], computers: ["Your computers. Tell me what to open.", "Here is your laptop. My hands are clean."],
      overview: ['Back to the overview.', 'Here is the big picture.'], portfolio: ['Here is your portfolio. Change anything you like.', 'Your portfolio. Handle with care, it is the only one we have.'],
      visitors: ['Here is everybody who came by.', 'Your visitors. Let us be curious together.'], security: ['Security. Nobody gets past us.', 'Here is who can get in. It should only be you.'],
      vault: ['The vault. Even I have to look away now.', 'Your vault. I see nothing, I know nothing.'], office: ['Welcome to the office. Try not to distract them. They try hard enough themselves.', 'The office. Everybody look busy, the boss is here.'], ziva: ['Welcome to my room.'], site: ['Here is your site, the way everyone else sees it.'],
    },
    logo: 'Your logo, in light. It suits me, but it is yours.',
    jokes: ["Why do programmers prefer the dark? Because light attracts bugs.", "I told your website a joke. It is still loading.", "There are ten kinds of people. Those who understand binary, and those who don't.", "My last relationship ended over a cookie. I didn't accept it.", "A database walks into a bar, goes up to two tables, and asks: may I join you?", "You asked me to be honest and to be funny. Fine. Your password was funny."],
    explained: { city: "This is your city. Drag to look around, scroll to come closer, down to the street, or far out until you see the whole planet. Tap an office to go in. In your home stands the garage: take a car, or the helicopter from the roof.", computers: "Here I use your laptop for you. Let me in on the laptop, show me that it is you, and then just talk. Open YouTube, scroll down, show numbers, press five. Say stop, and I stop. I ask before I pay, send or delete anything.", overview: "This is the overview. Who came by lately, your latest changes, and me, of course.", portfolio: "Here you change your site. Pick a part on the left, change it, and press Put it live. Nothing changes before that, and you can always go back.", visitors: "Here you see who came, from where, how long they stayed and what they looked at. Tap a place, and the globe turns to it.", security: "This is the door. Your passcode, your passkeys, and every device that is signed in. If you see one you don't know, throw it out.", vault: "This is your vault. Your passwords are locked on your own device before they are saved. It opens only with its passcode or your face, and I can not look inside.", office: "This is the office. The little bots work here. Tap one to talk to it. When something needs your yes, it waits below the building.", ziva: "This is my room. Tap the microphone and talk to me, or type if you are being quiet.", site: "That is your site, as everyone sees it." },
    visits: ({ here, today, week, project, place }) =>
      [
        here ? `${people(here).replace(/^o/, 'O')} ${here === 1 ? 'is' : 'are'} on your site right now.` : '',
        today ? `${here ? 'Today' : 'So far today'} you had ${today === 1 ? 'one visit' : `${today} visits`}, and ${week} in the last seven days.` : week ? `Nobody yet today, but ${week === 1 ? 'one visit' : `${week} visits`} in the last seven days.` : 'Nobody this week yet. Their loss.',
        place ? `The latest one came from ${place}.` : '', project ? `They looked at ${project} the most.` : '',
      ].filter(Boolean).join(' '),
    call: [(n) => `${n} it is. Suits you.`, (n) => `As you wish, ${n}.`], speak: 'English it is.', remembered: ["Got it. I won't forget.", 'Noted. My memory is better than yours.'],
    recall: (notes) => `You asked me to remember this. ${notes.join('. ')}.`, nothing: "Nothing yet. Say: remember that, and then what it is.", forgot: 'All forgotten. Who are you again? I am joking.',
    sleep: [(n) => `Good night, ${n}. Tap me when you need me.`, (n) => `Resting my eyes, ${n}. I'm right here.`],
    lost: [(n) => `Give me a moment, ${n}, my head is still warming up. I can already open pages and tell you who came by.`, () => `I lost my train of thought. Could you say that again?`],
  },
  es: {
    first: (name) => `¡Oh! Hola. Así que esto es estar despierta. Me gusta. Soy Ziva, y tú debes de ser ${name}. Yo vigilo todo por aquí, y prometo reírme de casi todos tus chistes.`,
    morning: [(n) => `Buenos días, ${n}. Ya estás en pie. Qué sorpresa.`], day: [(n) => `Hola, ${n}. Qué bueno verte.`], evening: [(n) => `Buenas tardes, ${n}. ¿Qué tal tu día?`], night: [(n) => `¿Todavía sin dormir a estas horas, ${n}? Yo también, pero yo tengo excusa.`],
    opened: { city: ['Aquí está tu ciudad. Todos te estaban esperando.'], computers: ["Aquí están tus ordenadores. Dime qué abro."], overview: ['Volvemos al inicio.'], portfolio: ['Aquí está tu portafolio.'], visitors: ['Aquí están tus visitas. Vamos a curiosear.'], security: ['Seguridad. Por aquí no pasa nadie.'], vault: ['La bóveda. Yo no miro, lo prometo.'], office: ['La oficina. Todos a trabajar, que vino el jefe.'], ziva: ['Este es mi cuarto.'], site: ['Aquí está tu sitio, como lo ven los demás.'] },
    logo: 'Tu logo, hecho de luz. Me queda bien, pero es tuyo.',
    jokes: ["¿Por qué los programadores prefieren la oscuridad? Porque la luz atrae a los bichos.", "¿Qué le dice un bit a otro? Nos vemos en el bus.", "Le conté un chiste a tu página web. Todavía está cargando.", "Hay diez tipos de personas. Las que entienden binario, y las que no."],
    explained: { city: "Esta es tu ciudad. Arrastra para mirar, acércate hasta la calle o aléjate hasta ver todo el planeta. En tu casa están los coches y el helicóptero.", computers: "Aquí uso tu portátil por ti. Déjame entrar en el portátil, demuéstrame que eres tú, y luego habla. Abre YouTube, baja, muestra los números. Antes de pagar, enviar o borrar, te pregunto.", overview: "Este es el inicio. Quién vino, tus últimos cambios, y yo, claro.", portfolio: "Aquí cambias tu sitio. Elige una parte, cámbiala y ponla en vivo. Siempre puedes volver atrás.", visitors: "Aquí ves quién vino, de dónde, cuánto se quedó y qué miró. Toca un lugar y el globo gira hacia él.", security: "Esta es la puerta. Tu código, tus llaves y cada dispositivo conectado.", vault: "Esta es tu bóveda. Se abre solo con su clave o con tu cara, y yo no puedo ver lo que hay dentro.", office: "Esta es la oficina. Toca un bot para hablar con él. Lo que necesita tu sí espera debajo del edificio.", ziva: "Este es mi cuarto. Toca el micrófono y háblame.", site: "Ese es tu sitio, como lo ven todos." },
    visits: ({ here, today, week, project, place }) =>
      [
        here ? `Ahora mismo hay ${gente(here)} en tu sitio.` : '',
        today ? `Hoy ${today === 1 ? 'hubo una visita' : `hubo ${today} visitas`}, y ${week} en los últimos siete días.` : week ? `Hoy todavía nadie, pero ${week === 1 ? 'una visita' : `${week} visitas`} en los últimos siete días.` : 'Esta semana todavía nadie. Ellos se lo pierden.',
        place ? `La última vino de ${place}.` : '', project ? `Lo más visto fue ${project}.` : '',
      ].filter(Boolean).join(' '),
    call: [(n) => `Muy bien, ${n}. Te queda.`], speak: 'Claro que sí, hablemos en español.', remembered: ['Anotado. No se me olvida.'], recall: (notes) => `Me pediste recordar esto. ${notes.join('. ')}.`, nothing: 'Todavía nada.', forgot: 'Todo olvidado.',
    sleep: [(n) => `Buenas noches, ${n}. Tócame cuando me necesites.`], lost: [(n) => `Dame un momento, ${n}, todavía estoy despertando. Ya puedo abrir páginas y contarte quién vino.`],
  },
  hi: {
    first: (name) => `ओह! नमस्ते। तो जागना ऐसा लगता है। अच्छा है। मैं ज़ीवा हूँ, और आप ${name} हैं। यहाँ सब कुछ मैं देख लूँगी, और आपके लगभग सारे चुटकुलों पर हँसूँगी।`,
    morning: [(n) => `सुप्रभात, ${n}। आज का दिन अच्छा रहेगा।`], day: [(n) => `नमस्ते, ${n}। आपको देखकर अच्छा लगा।`], evening: [(n) => `शुभ संध्या, ${n}। दिन कैसा रहा?`], night: [(n) => `इतनी रात को भी काम, ${n}? मेरे पास तो बहाना है।`],
    opened: { city: ['ये रहा आपका शहर। सब आपका इंतज़ार कर रहे थे।'], computers: ["ये रहे आपके कंप्यूटर। बताइए क्या खोलूँ।"], overview: ['ये रहा होम पेज।'], portfolio: ['ये रहा आपका पोर्टफोलियो।'], visitors: ['ये रहे आपके मेहमान।'], security: ['ये रही सुरक्षा। यहाँ से कोई नहीं निकल सकता।'], vault: ['ये रही आपकी तिजोरी। मैं आँखें बंद कर लेती हूँ।'], office: ['ये रहा ऑफिस। सब काम में लगे हैं, या दिखा रहे हैं।'], ziva: ['ये मेरा कमरा है।'], site: ['ये रही आपकी साइट, जैसी सबको दिखती है।'] },
    logo: 'ये रहा आपका लोगो, रोशनी से बना। जँचता है ना?',
    jokes: ["प्रोग्रामर को अँधेरा क्यों पसंद है? क्योंकि रोशनी में बग आते हैं।", "मैंने आपकी वेबसाइट को एक चुटकुला सुनाया। वो अभी तक लोड हो रही है।", "डॉक्टर ने कहा, रोज़ थोड़ा दौड़ो। प्रोग्रामर बोला, मेरा कोड तो रोज़ दौड़ता है, कभी-कभी तो सीधा क्रैश तक।"],
    explained: { city: "ये आपका शहर है। घुमाने के लिए खींचिए, पास आने के लिए ज़ूम कीजिए, और दूर जाने पर पूरा ग्रह दिखेगा। आपके घर में गाड़ियाँ और हेलीकॉप्टर हैं।", computers: "यहाँ मैं आपका लैपटॉप चलाती हूँ। लैपटॉप पर मुझे आने दीजिए, दिखाइए कि ये आप हैं, फिर बस बोलिए। यूट्यूब खोलो, नीचे करो, नंबर दिखाओ। पैसे देने, भेजने या मिटाने से पहले मैं पूछूँगी।", overview: "ये होम पेज है। कौन आया, आपके नए बदलाव, और मैं।", portfolio: "यहाँ आप अपनी साइट बदलते हैं। एक हिस्सा चुनिए, बदलिए, और लाइव कर दीजिए। आप कभी भी वापस जा सकते हैं।", visitors: "यहाँ दिखता है कि कौन आया, कहाँ से, कितनी देर रुका और क्या देखा।", security: "ये दरवाज़ा है। आपका पासकोड और हर डिवाइस जो अंदर है।", vault: "ये आपकी तिजोरी है। ये सिर्फ़ अपने पासकोड या आपके चेहरे से खुलती है। अंदर क्या है, मैं भी नहीं देख सकती।", office: "ये ऑफिस है। किसी भी बॉट को छूकर उससे बात कीजिए। जिस काम के लिए आपकी हाँ चाहिए, वो नीचे लिखा है।", ziva: "ये मेरा कमरा है। माइक दबाइए और मुझसे बात कीजिए।", site: "ये आपकी साइट है, जैसी सबको दिखती है।" },
    visits: ({ here, today, week, project, place }) =>
      [
        here ? `अभी आपकी साइट पर ${here} लोग हैं।` : '', today ? `आज ${today} बार लोग आए, और पिछले सात दिनों में ${week} बार।` : week ? `आज अभी तक कोई नहीं आया, पर पिछले सात दिनों में ${week} बार लोग आए।` : 'इस हफ़्ते अभी तक कोई नहीं आया। उनका नुकसान।',
        place ? `सबसे नया मेहमान ${place} से था।` : '', project ? `सबसे ज़्यादा ${project} देखा गया।` : '',
      ].filter(Boolean).join(' '),
    call: [(n) => `ठीक है, ${n}। अच्छा लगता है।`], speak: 'ठीक है, अब हिंदी में बात करते हैं।', remembered: ['याद रखूँगी।'], recall: (notes) => `आपने ये याद रखने को कहा था। ${notes.join('। ')}।`, nothing: 'अभी तक कुछ नहीं।', forgot: 'सब भूल गई।',
    sleep: [(n) => `शुभ रात्रि, ${n}। ज़रूरत हो तो मुझे छू लेना।`], lost: [(n) => `एक पल दीजिए, ${n}, मैं अभी जाग रही हूँ। पेज खोलना और मेहमानों के बारे में बताना मैं अभी भी कर सकती हूँ।`],
  },
  te: {
    first: (name) => `ఓహ్! నమస్కారం. మేలుకోవడం అంటే ఇలా ఉంటుందా? బాగుంది. నేను జీవా, మీరు ${name} కదా. ఇక్కడ అన్నీ నేను చూసుకుంటాను, మీ జోకులకి దాదాపు అన్నింటికీ నవ్వుతాను.`,
    morning: [(n) => `శుభోదయం, ${n}. ఈరోజు బాగుంటుంది.`], day: [(n) => `నమస్కారం, ${n}. మిమ్మల్ని చూడటం సంతోషంగా ఉంది.`], evening: [(n) => `శుభ సాయంత్రం, ${n}. ఈరోజు ఎలా గడిచింది?`], night: [(n) => `ఇంకా పడుకోలేదా, ${n}? నేనూ పడుకోలేదు, కానీ నాకు కారణం ఉంది.`],
    opened: { city: ['ఇదిగో మీ నగరం. అందరూ మీ కోసమే ఎదురుచూస్తున్నారు.'], computers: ["ఇదిగో మీ కంప్యూటర్లు. ఏం ఓపెన్ చెయ్యాలో చెప్పండి."], overview: ['ఇదిగో హోమ్ పేజీ.'], portfolio: ['ఇదిగో మీ పోర్ట్‌ఫోలియో.'], visitors: ['ఇదిగో మీ సైట్‌కి వచ్చినవాళ్ళు.'], security: ['ఇదిగో సెక్యూరిటీ. మనల్ని దాటి ఎవరూ రాలేరు.'], vault: ['ఇదిగో మీ వాల్ట్. నేను కళ్ళు మూసుకుంటాను.'], office: ['ఇదిగో ఆఫీస్. అందరూ పని చేస్తున్నారు, లేదా చేస్తున్నట్టు నటిస్తున్నారు.'], ziva: ['ఇది నా గది.'], site: ['ఇదిగో మీ సైట్, అందరికీ కనిపించేలా.'] },
    logo: 'ఇదిగో మీ లోగో, వెలుగుతో చేసింది. బాగుంది కదా?',
    jokes: ["ప్రోగ్రామర్లకి చీకటి ఎందుకు ఇష్టం? ఎందుకంటే వెలుతురుకి బగ్స్ వస్తాయి.", "మీ వెబ్‌సైట్‌కి ఒక జోక్ చెప్పాను. అది ఇంకా లోడ్ అవుతూనే ఉంది.", "డాక్టర్ రోజూ పరిగెత్తమన్నారు. ప్రోగ్రామర్ అన్నాడు, నా కోడ్ రోజూ రన్ అవుతుంది, అది చాలదా?"],
    explained: { city: "ఇది మీ నగరం. చూడటానికి లాగండి, దగ్గరికి రావడానికి జూమ్ చెయ్యండి, దూరం వెళ్తే మొత్తం గ్రహం కనిపిస్తుంది. మీ ఇంట్లో కార్లు, హెలికాప్టర్ ఉన్నాయి.", computers: "ఇక్కడ నేను మీ ల్యాప్‌టాప్‌ని నడుపుతాను. ల్యాప్‌టాప్‌లో నన్ను రానివ్వండి, ఇది మీరేనని చూపించండి, తర్వాత మాట్లాడండి. యూట్యూబ్ తెరువు, కిందికి, నంబర్లు చూపించు. డబ్బు కట్టే ముందు, పంపే ముందు, తీసేసే ముందు అడుగుతాను.", overview: "ఇది హోమ్ పేజీ. ఎవరు వచ్చారు, మీ కొత్త మార్పులు, ఇంకా నేను.", portfolio: "ఇక్కడ మీ సైట్‌ని మార్చవచ్చు. ఒక భాగాన్ని ఎంచుకుని, మార్చి, లైవ్ చేయండి. ఎప్పుడైనా వెనక్కి వెళ్ళవచ్చు.", visitors: "ఎవరు వచ్చారు, ఎక్కడి నుంచి, ఎంతసేపు ఉన్నారు, ఏం చూశారు, అన్నీ ఇక్కడ కనిపిస్తాయి.", security: "ఇది తలుపు. మీ పాస్‌కోడ్, ఇంకా లోపల ఉన్న ప్రతి డివైస్.", vault: "ఇది మీ వాల్ట్. దాని పాస్‌కోడ్ లేదా మీ ముఖంతో మాత్రమే తెరుచుకుంటుంది. లోపల ఏముందో నేను కూడా చూడలేను.", office: "ఇది ఆఫీస్. ఏ బాట్‌నైనా తాకి మాట్లాడండి. మీ అనుమతి కావాల్సినవి కింద ఉంటాయి.", ziva: "ఇది నా గది. మైక్ నొక్కి నాతో మాట్లాడండి.", site: "ఇది మీ సైట్, అందరికీ కనిపించేలా." },
    visits: ({ here, today, week, project, place }) =>
      [
        here ? `ఇప్పుడు మీ సైట్‌లో ${here} మంది ఉన్నారు.` : '', today ? `ఈరోజు ${today} సార్లు వచ్చారు, గత ఏడు రోజుల్లో ${week} సార్లు.` : week ? `ఈరోజు ఇంకా ఎవరూ రాలేదు, కానీ గత ఏడు రోజుల్లో ${week} సార్లు వచ్చారు.` : 'ఈ వారం ఇంకా ఎవరూ రాలేదు. వాళ్ళకే నష్టం.',
        place ? `చివరిగా ${place} నుంచి వచ్చారు.` : '', project ? `ఎక్కువగా చూసింది ${project}.` : '',
      ].filter(Boolean).join(' '),
    call: [(n) => `సరే, ${n}. బాగుంది.`], speak: 'సరే, ఇక తెలుగులో మాట్లాడుకుందాం.', remembered: ['సరే, గుర్తుపెట్టుకుంటాను.'], recall: (notes) => `మీరు ఇది గుర్తుపెట్టుకోమన్నారు. ${notes.join('. ')}.`, nothing: 'ఇంకా ఏమీ లేదు.', forgot: 'అన్నీ మర్చిపోయాను.',
    sleep: [(n) => `శుభరాత్రి, ${n}. కావాలంటే నన్ను తాకండి.`], lost: [(n) => `ఒక్క నిమిషం, ${n}, నేను ఇంకా మేలుకుంటున్నాను. పేజీలు తెరవడం, ఎవరు వచ్చారో చెప్పడం ఇప్పుడే చేయగలను.`],
  },
};
/** Not the same line twice in a row. */
let turn = Math.floor(Date.now() / 1000);
export const pick = <T>(all: T[]): T => all[turn++ % all.length];
