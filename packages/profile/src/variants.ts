import { cuts, filmText, type AnswerId } from './lines';
import { derive, refill } from './derive';
import { jobs } from './facts';
import { addedIdOf, addedProjects } from './names';
import { storyLines } from './stories';

const c = Object.fromEntries(Object.entries(cuts).map(([id, { text }]) => [id, text])) as Record<keyof typeof cuts, string>;

/**
 * More ways to answer the same thing, so that nobody hears a line twice. The first answer is the film in answers.json;
 * these follow each time the subject comes up again. On a call, the ones he can be heard saying go first.
 */
export const variants: Record<AnswerId, string[]> = {
  hello: [
    c.askMe,
    'Hello again. Pick anything: a project, a job, or the tools I use.',
    'Hey. The projects are the fun part, because you can play with them. Shall we start there?',
    "Hi. If you're in a hurry, ask for the project I'm proudest of.",
  ],
  'how-are-you': [
    'Still good, and still on the same sofa. What can I show you?',
    'All green, as my dashboards would say. How can I help?',
    'Doing great. Ask me something difficult and we will see if that lasts.',
    'Very well, thank you. Shall we look at some work?',
  ],
  about: [
    filmText('strengths'),
    `I build finance platforms and the AI that runs their paperwork. ${c.rightNow}`,
    "In short: React and Angular in front, Node.js and NestJS behind, five years of it, in the US and India. I own a feature from its design to its support in production.",
    "I studied in Chennai and Connecticut, started in healthcare software, and moved into finance: public money at State of New York, wealth management at Betterment, and now global mobility at Vialto Partners.",
    "The part that isn't on a resume headline: I like the unglamorous end of software, where money or a medical claim has to arrive and nobody notices it did.",
  ],
  strengths: [
    filmText('team'),
    'I make slow things fast and old things safe to change. Lookups got 40 percent faster at Betterment, and State of New York releases without downtime.',
    'I bring AI into real processes without letting it run loose. It drafts, my code checks, a person approves.',
    'I work well with the people around the code: product owners, analysts, auditors and testers.',
    'You get someone who has done the front end, the back end, the pipeline and the night it broke.',
  ],
  projects: [
    `Here they are. ${c.which}`,
    'Seven of them, each with something to try. Say "all of them", or name one: Vialto, Betterment, State of New York, healthcare, the café, Nexora or Balam.',
    "If you only have time for one, make it the AI workflow platform. Shall I open it, or go through all of them?",
    'For AI, pick Vialto. For money moving safely, Betterment or State of New York. For something pretty, the café. Which one?',
  ],
  cafe: [
    'It is a real café in Kondapur, Hyderabad. All 90 menu items can be searched, and ordering, calling or directions are never more than two taps away.',
    "The coffee film is tied to the scroll, so the visitor pours the cup. It's built with Next.js, Tailwind CSS and GSAP, and it goes live on every push through GitHub Actions.",
    'The hard part was making all that movement stay light on a small phone, and still work for people who turn motion off.',
    'You can use the live site right here, beside the write-up. Try the drink picker, it is my favourite bit.',
  ],
  vialto: [
    `${c.finalSay} ${c.effort}`,
    'Cases there start with a long questionnaire. Orkes Conductor runs the steps, OCR and Azure OpenAI read and draft, NestJS checks, and failed steps retry by themselves. Cases move 60 percent faster.',
    'My part was the workflow platform itself: the NestJS services, the document pipelines, the links to the case system, and running it on Azure Kubernetes at 30 percent lower cost.',
    'What I like about it is where it stops. The machine never sends anything on its own: a person reads the draft and approves it, or sends it back.',
  ],
  betterment: [
    `${c.tuned} ${c.faster}`,
    'A trade there is validated, cleared, settled and matched to the ledger. I led the epics for matching, settlement and balancing across custodians.',
    'The services were split with Domain-Driven Design and CQRS: portfolios, asset allocation and risk each scale by themselves. Azure Service Bus carries the settlement confirmations.',
    'I also built the anomaly detection that flags suspicious transactions, and the Angular 15 dashboards with NgRx and RxJS that advisors watch live.',
  ],
  'new-york': [
    `${c.stages} ${c.coverage}`,
    'Old accounting and treasury applications became Node.js microservices, with ActiveMQ between the payment services, so one could restart without the others noticing.',
    'I built the Angular dashboards for fund disbursements, revenue and budgets, and revenue forecasting with Azure Machine Learning.',
    'We worked with auditors on GAAP, SOX and NIST, and code quality went up by 25 percent. You can stop a server in the demo and watch the payments carry on.',
  ],
  healthcare: [
    'Eligibility, prior authorization and claims, answered in real time by NestJS APIs. That was at 7Conserve, for a healthcare client.',
    'I also built the React dashboards that providers and care coordinators use, made to be accessible and to work on any screen.',
    'It ran on AWS in line with HIPAA: Fargate for the services, Lambda and SQS for updates, S3 for documents.',
    'In the demo, try sending the MRI claim without an approval. It comes back with the reason, which is exactly what providers needed.',
  ],
  nexora: [
    'Nexora is a sales app I built on my own: deals, customers, schedule, invoices and reports in one place. It is running right here, so press anything.',
    'I made it because small teams keep deals in one tool and invoices in another. React and TypeScript in front, with Supabase and a Node.js API behind.',
    'My favourite part is the automations: when a deal is won, the follow-up tasks create themselves.',
    'The board is the heart of it. A deal moves from new to won, and the forecast changes with it.',
    'Everything you see in it is sample data. The code is public, and the live version is by invitation.',
  ],
  balam: [
    'Balam is a workout app for people who train at home. Press start, and it calls every exercise, round and break.',
    'It is React Native with Expo, so one code base runs on phones and in this browser. Supabase keeps streaks and friend groups.',
    'There are 110 exercises in it, each one drawn, and none of them needs a gym.',
    'I like how little you have to do. One tap and it runs: rounds, reps, breaks, even the sound.',
    'You can use it here without an account. Your knees are your own responsibility.',
  ],
  certificates: [
    'Azure Solutions Architect Expert from Microsoft, Professional Cloud Architect from Google Cloud, and AI Practitioner from AWS.',
    'One from each big cloud. The Azure one is the closest to my daily work.',
    'Three so far: two on architecture and one on AI. Tap a badge to see what it covers.',
    'Same three as before, I promise I would have told you. Azure, Google Cloud and AWS.',
  ],
  'ai-work': [
    `${c.reads} ${c.effort}`,
    'Azure OpenAI writes the drafts, OCR reads the scans, and Orkes Conductor keeps the steps in order and retries what fails.',
    'Besides text, I have used Azure Cognitive Services to flag suspicious transactions and Azure Machine Learning to forecast revenue.',
    'My rule is simple: AI may suggest, it may not decide. Anything sensitive waits for a person.',
  ],
  cloud: [
    filmText('certificates'),
    'On Azure I use Kubernetes, API Management, Functions, Storage, Monitor and Azure OpenAI. On AWS: Fargate, Lambda, S3, SQS and CloudWatch.',
    'Moving the Vialto platform to Azure Kubernetes with Redis cut running costs by 30 percent, while it carried twice the volume.',
    'On Google Cloud I am a certified Professional Cloud Architect: Kubernetes Engine, Cloud Run, Pub/Sub, Cloud SQL and the rest.',
  ],
  devops: [
    `${c.runsOn} ${c.pipelines}`,
    'GitLab CI/CD at Vialto, Azure DevOps at Betterment, Jenkins at State of New York, and AWS CodePipeline before that.',
    'Terraform sets up the environments and Helm holds the settings for each one, so test and production do not drift apart.',
    'I like boring releases. One server leaves, gets updated, comes back, and nobody has to stay late.',
  ],
  testing: [
    'Jest and React Testing Library for units, Playwright for the whole path, Postman for the APIs, and SonarQube as the gate nothing gets around.',
    'In Angular I have used Jasmine and Karma, and Mocha with Chai for Node.js services.',
    'I test the way things fail, not only the way they work: the late message, the double click, the wrong amount.',
    'This site is tested too. Playwright presses the same buttons you do, on a desktop and on a phone.',
  ],
  security: [
    c.auditors,
    'OAuth 2.0, OpenID Connect and JWT for sign-in, Azure Active Directory and single sign-on for staff, and roles that decide who sees what.',
    'The rules depend on the job. PCI DSS, SEC 17a-4 and FINRA 4511 at Betterment, SOX, GAAP and NIST for the state, HIPAA in healthcare.',
    'Security scanning runs in the pipeline, so a known weakness is caught before anyone has to argue about it.',
  ],
  data: [
    c.tuned,
    'PostgreSQL first, then MongoDB, SQL Server and Azure SQL, with Redis in front of whatever is asked for most.',
    'For work that can wait a second, I use messages: Kafka, Azure Service Bus, ActiveMQ or Amazon SQS.',
    'In SQL Server I wrote the stored procedures for net asset values, fee accruals and reconciliation.',
  ],
  messaging: [
    'I connect services with messages, so one can be slow without stopping the rest. Kafka at Vialto, Azure Service Bus at Betterment, ActiveMQ at State of New York, and Amazon SQS in healthcare.',
    'At State of New York, ActiveMQ sat between the payment services, so any of them could restart without losing a payment.',
    'Azure Service Bus carried the settlement confirmations at Betterment, and kept the backlog down on busy days.',
    'Kafka for streams that many services read, a queue for work that one service has to finish. That is how I choose.',
    'Four brokers in four jobs. The names change, the rule stays: assume every message can arrive twice.',
  ],
  frontend: [
    `${c.inFront} ${c.dashboards}`,
    'React up to version 19 with Next.js, and Angular 12 to 15 with NgRx and RxJS. React Query, Material UI and Bootstrap where they fit.',
    'For live market feeds I used RxJS and NgRx, so the numbers move and the page does not jump.',
    'I care about the small things: keyboards, screen readers, small phones, and pages that open fast.',
  ],
  backend: [
    `${c.behind} ${c.runsOn}`,
    'Versioned REST APIs with guards, validation and Swagger pages, and background workers for anything slow.',
    'Every job I have had ran on Node.js and NestJS, so this is where I am most at home.',
    'I split a system where the business splits, not where the code happens to. That is what Domain-Driven Design and CQRS were for at Betterment.',
  ],
  observability: [
    'I watch what I ship. Grafana and Azure Monitor at Vialto, Splunk at Betterment, AppDynamics at State of New York and CloudWatch in healthcare.',
    'At Betterment the Splunk dashboards looked for odd transactions, not only for slow pages.',
    'I do production support myself, down to the root cause, so I log the things I will want to know at two in the morning.',
    'PowerShell scripts took over the nightly reconciliation, so nobody had to press the button.',
    'Good monitoring is quiet. It speaks when something is wrong, and says what.',
  ],
  architecture: [
    'Microservices, split along the business with Domain-Driven Design, with CQRS where reading and writing pull in different directions.',
    'Events between services, so each one can be released, scaled or restarted alone. That is how State of New York releases with no downtime.',
    'Inside a service I keep to Clean Architecture and SOLID, with repositories and dependency injection, so the parts can be tested and replaced.',
    'I also like not splitting. One well-kept service beats three that always change together.',
    'At Vialto, workflows can branch and retry by themselves, because the state lives in Orkes Conductor and PostgreSQL, not in somebody\'s memory.',
  ],
  education: [
    "A master's in computer science and information technology in Connecticut, after a bachelor's in computer science and engineering in Chennai.",
    'SRM University from 2016 to 2020, then Sacred Heart University from 2022 to 2023.',
    "Two degrees, two countries. Tap one and you'll see me throw the cap.",
    'The certificates came after: Azure, Google Cloud and AWS.',
  ],
  team: [
    `${c.mentor} ${c.expensive}`,
    'Agile teams with product owners, business analysts, testers and architects. I have led delivery from the first ticket to the release.',
    'In a review I ask questions before I ask for changes. Often the author knows something I do not.',
    'I write things down: API specifications, diagrams and playbooks, so new people are useful in days and audits are short.',
  ],
  experience: [
    `${filmText('experience')} ${c.rightNow}`,
    'Four jobs so far: Vialto Partners now, Betterment before that, State of New York, and 7Conserve in India where I started. Which one would you like?',
    'Healthcare first, then public finance, then wealth management, now global mobility. The rules change, the need to get it right does not.',
    'Senior since November 2024. Before that, full-stack engineer at State of New York from July 2023, and full-stack developer at 7Conserve from June 2020.',
  ],
  contact: [
    c.email,
    'sarikondadinesh4@gmail.com is the quickest way to the real me. LinkedIn works too: linkedin.com/in/rdinesh89.',
    'In the US now, and happy to move for the right team, anywhere in the world.',
    'Write to me with the role and the team, and I will answer that one myself.',
  ],
  stack: [
    filmText('frontend'),
    filmText('backend'),
    'TypeScript end to end. React, Next.js and Angular on the screen, NestJS behind it, PostgreSQL, MongoDB and Redis below, and Kafka or Service Bus in between.',
    'This website is a fair sample: Next.js, React, TypeScript, NestJS, PostgreSQL and Redis.',
  ],
  site: [
    c.takeYou,
    'You can say or type where to go: work, experience, skills, education or contact. "Next project" and "go back" work too.',
    'Try the demos in the projects. You can approve a case, place a trade, or switch off a server.',
    'Ask me to show you around and I will walk you through everything, one thing at a time.',
  ],
  ai: [
    "An AI version, yes. The face and the voice are Dinesh's, the facts come from his resume.",
    'Half and half: his career, my batteries.',
    'I am software. The real one drinks coffee and answers email.',
    "I'm his AI version. Same career, same jokes, much better sleep.",
    'Built, not born. But everything I tell you about the work really happened to the real one.',
    'Not the real one, no. If you like what you hear, write to him.',
  ],
  private: [
    c.email,
    'That one belongs in a real conversation, not with my AI version. Write to me and I will answer it properly.',
    "I leave that to the real Dinesh. He'll reply if you write.",
    "Ah, that one I keep for a proper chat. Drop me an email and we'll talk about it.",
    "Good question, wrong place, I'm afraid. Send me a line and you'll get a real answer.",
    "I'd rather say that to you myself than through a website. My email is on the resume.",
    'Pay, visas and dates are for me to discuss in person. Everything about my work, you can ask here.',
  ],
  thanks: [
    `${c.goodTalking} ${c.email}`,
    'You are welcome. Come back any time, I am always on this sofa.',
    'My pleasure. The projects stay open if you want to play a little longer.',
    'Thank you. Good luck with your day.',
  ],
  'off-topic': [
    c.allYours,
    'I will stay out of that one. My work, on the other hand, I can talk about all day.',
    'Not my subject, sorry. Shall we go back to the projects?',
    "Ha, if I knew that, I'd be on a different sofa. Ask me something about software?",
    "I'd only be guessing, and I don't guess well. What I do know is how to move money without losing any.",
    "That's a fun one, but it's not mine. Want to hear about the time we cut paperwork by 70 percent instead?",
    "Oh, you don't want my opinion on that. On clean code, you'd get an hour.",
    'You will find better answers to that elsewhere. For software, stay with me.',
  ],
  fallback: [
    c.tryAsking,
    c.knowWhat,
    "I didn't quite get that. Could you say it in another way?",
    'Sorry, I lost you for a second there. What was that?',
    'Hmm, I caught the sound but not the words. One more time?',
    'Wait, say that again? I want to be sure I answer the right thing.',
    'My ears are having a moment. Was that about a project, or about me?',
    'I think I missed the important part. What did you want to know?',
    'Oh, that went right past me. Try me once more, maybe a little slower?',
    "Let me make sure I'm with you. Is it the work you're asking about, or something else?",
    'The line crackled just then, or maybe that was me. Could you repeat it?',
    "I don't have that one. You could ask what I built, where I worked, or how I use AI.",
    'That is not in my notes. The real Dinesh would know: sarikondadinesh4@gmail.com.',
  ],
  /** He heard something, but it makes no sense. A small apology, and every time in other words. */
  'say-again': [
    'Sorry, can you repeat that for me?',
    "I didn't catch all of that. Could you put it another way?",
    'Sorry, you slipped away from me there. What was that?',
    'Hmm, I heard you, but not the words. One more time?',
    'Wait, once more? I want to answer the right thing.',
    'Oh, sorry, that went right past me. Try me once more, maybe a little slower?',
    'I missed the important bit, I think. What did you want to know?',
    'Pardon? I was with you until the middle of that.',
    'Sorry, the line crackled just then, or maybe that was me. Could you repeat it?',
    'My ears are having a moment. Would you mind saying that again?',
  ],
  /** The second time in a row: more of the same would only annoy, so he makes it easy. */
  'say-again-help': [
    "Still not catching it, sorry. Was it about a project, my experience, or something else?",
    "That's on me, not you. Try just a word or two, like experience or skills.",
    "I'm sorry, I keep missing it. You can also type it, and I'll answer right away.",
    "Let's try it another way. Is it the work you want to see, or would you like to ask me something?",
  ],
  /** "Open the kitchen": he knows they want to go somewhere, but not where. */
  'which-place': [
    'Sorry, where to? I can open my work, experience, skills or certificates.',
    "I didn't catch the last bit. Which page or project should I open?",
    "I'd love to take you there, but I missed the name. Can you say it once more?",
    "Hmm, I don't think I have that one. Did you mean one of the projects, or a section like skills?",
    'Sorry, open which one? The café, the fitness app, or something else?',
  ],
  /** Heard and understood, but the answer is nowhere in his facts. */
  'not-known': [
    "You know what, I don't have a good answer to that one, and I won't make one up. Ask me how I built something, though.",
    "Hmm, that one's beyond me. The real me would know, so it's worth an email.",
    "Honestly? No idea. But I like the question. What made you think of it?",
    "I'd be making it up, and you'd notice. Can I tell you about a project instead?",
    "That never made it into my memory. Write to me and the human version will answer.",
    "Good one. You've found a gap in my story. Want to try me on the work?",
    "I'm not sure, so I'd rather say so. What I can tell you is anything about the seven projects.",
    "Ooh, nobody has asked me that yet. I don't know, but I can find you something just as interesting.",
    "That's outside what I remember. Shall we talk about what I build all day?",
    "I'll be straight with you, I don't know. Next question, I'm warmed up now.",
  ],

  /* Places he shows. Each one ends by asking what to explain. */
  'go-projects': [
    'Here is everything I have built. Name one, and I will open it.',
    'All seven, on one wall. Say "open Nexora", or whichever you like.',
    'The whole collection. You can filter it, or just tell me where to go.',
    'Back at the wall. Which one this time?',
    'Everything in one place. Say "show me how it works" once you are in one.',
  ],
  'go-experience': [
    `${filmText('experience')} ${c.which}`,
    'Here is my experience: four companies. Shall I go through all of them, or one?',
    'Back at my experience. Everything, or one company in particular?',
    'This is where I have worked. Name a company, or say "all of them".',
    'Here you are. Vialto, Betterment, State of New York or 7Conserve?',
  ],
  'go-skills': [
    `${filmText('stack')} ${c.which}`,
    'These are my skills, in eleven groups. Shall I go through all of them, or one?',
    'Here are the skills again. The whole list, or one area?',
    'Pick an area: frontend, backend, AI, data, cloud, security, testing. Or say "all of them".',
    'Here you are. Which area would you like?',
  ],
  'go-education': [
    `${filmText('education')} ${filmText('certificates')}`,
    'My degrees and certificates. Shall I go through all of them, or one?',
    'Here they are again. A degree, a certificate, or everything?',
    'Two degrees and three certificates. Which one?',
    'Here you are. Tap a badge, or tell me which one to open.',
  ],
  videos: [
    "Yeah, I do. I'm on YouTube, with short videos about AI engineering and full-stack work. You can watch them right here.",
    'I have a YouTube channel, yes. Mostly quick ones about new AI tools, and what I learn building real systems.',
    "I do, on YouTube. They're short, and you can play them on this site. Want to see them?",
  ],
  'go-videos': [
    'Here are my videos. They play right here, without leaving the site.',
    'My YouTube videos and shorts, all in one place. Pick one to watch it.',
    'Here you are, the videos. The newest one comes first.',
  ],
  'go-contact': [
    `${filmText('contact')} ${c.email}`,
    'Here is how to reach me: sarikondadinesh4@gmail.com, or LinkedIn.',
    'My email and LinkedIn are right here. The resume is one button away.',
    'You found the contact part again. I take that as a good sign.',
    'Here you are. Write whenever you like.',
  ],

  /* One job, told from where he worked rather than what he built. */
  'at-vialto': [
    `${c.rightNow} ${c.reads} ${c.effort}`,
    'Vialto Partners, since January 2026. I build the workflow platform, look after it in production, and mentor developers through code reviews.',
    'It is a global mobility, tax and immigration firm with more than 10,000 clients in over 150 countries. My platform handles their questionnaires and documents.',
    'Day to day: React 19 and Next.js in front, NestJS services behind, Orkes Conductor for the workflows, and Kafka between them, on Azure Kubernetes.',
    'The numbers so far: 70 percent less manual work, cases 60 percent faster, costs down 30 percent.',
  ],
  'at-betterment': [
    `${filmText('betterment')} ${c.tuned}`,
    'Betterment, from November 2024 to January 2026. I led the epics for transaction matching, settlement and ledger balancing.',
    'It is a digital wealth manager with over a million customers and more than 70 billion dollars under management, so a wrong number is a very visible mistake.',
    'I worked with audit and compliance on SEC 17a-4 and FINRA 4511, and built the detection that flags suspicious transactions.',
    'Angular 15 with NgRx in front, NestJS behind, PostgreSQL and SQL Server below, and Azure Service Bus carrying the settlements.',
  ],
  'at-state-of-ny': [
    `${filmText('new-york')} ${c.coverage}`,
    'State of New York, from July 2023 to October 2024. Payments, treasury and revenue systems, moved from old applications to Node.js microservices.',
    'I built the Angular dashboards for disbursements, revenue and budgets, and the forecasting in Azure Machine Learning.',
    'Releases went out during peak payment periods, with no downtime, through Jenkins and Azure DevOps to Kubernetes.',
    'It taught me patience with auditors, and respect for systems older than my career.',
  ],
  'at-7conserve': [
    `${filmText('healthcare')} ${c.auditors}`,
    '7Conserve IT Solutions in India, from June 2020 to February 2022. The first job on my resume, for a healthcare client.',
    'I built the APIs for eligibility, prior authorization and claims, and the React dashboards for providers and care coordinators.',
    'It ran on AWS in line with HIPAA: Fargate, Lambda, SQS and S3, released through CodePipeline.',
    'That is where I learned that a slow report is also a bug. I tuned the PostgreSQL queries until it was not.',
  ],

  /* He goes through a whole section. */
  'walk-work': ["All seven, then. Stop me whenever you like.", 'From the top. Say "next" to skip one.', 'All of them again, happily. Interrupt me any time.', 'Here we go: seven stories, best one first.', 'Settle in, all of them coming up.'],
  'walk-experience': ['The whole story, then, starting with today.', 'All four, newest first. Say "next" to skip one.', 'Once more through all of them. Interrupt me any time.', 'From Vialto back to where it began.', 'Four companies, one after another.'],
  'walk-skills': ['All of them, then. I will keep each one short.', 'One area at a time. Say "next" to skip one.', 'Every area again. Interrupt me any time.', 'Let us walk down the whole shelf.', 'Everything on the list, front to back.'],
  'walk-education': ['Both degrees and all three certificates, then.', 'One at a time. Say "next" to skip one.', 'Again, from the start.', 'Caps and badges, coming up.', 'School first, then the badges.'],
  'walk-site': ['Come along, I will show you everything. Stop me whenever you like.', 'The full tour. Say "next" to skip ahead.', 'Once more around. Interrupt me any time.', 'After you. No, wait, after me.', 'Everything, front door to back door.'],
  /* Before he runs a project on the screen. */
  'show-betwen-us': ['Back to the café, then. Mind the beans.', 'One more coffee coming up. Watch the page.', 'Sure, let us scroll through it together.', 'The café again. Keep an eye on the cup.'],
  'show-vialto': ['Let me run another case. Follow the pointer.', 'Same machine, I press the buttons and you watch.', 'All right, from the questionnaire to the approval.', 'Here comes Maya again. She travels a lot.'],
  'show-betterment': ['Another trade, then. Watch the checks.', 'I will try to spend too much first. It will not let me.', 'From order to ledger, one more time.', 'Let me move some pretend money.'],
  'show-state-of-ny': ['I will switch a server off again. Nobody panic.', 'Watch the lost count. It stays where it is.', 'One more release, with the payments still running.', 'Let us be rude to a server.'],
  'show-healthcare': ['Another claim, first the wrong way and then the right one.', 'Watch the second check, that is where it goes wrong.', 'Let me send that MRI claim again.', 'From refused to accepted, step by step.'],
  'show-nexora': ['The sales app again. Watch the deals move.', 'Let me click through it, you just follow the pointer.', 'One more lap: board, calendar, invoices, automations.', 'Sure, I will play the salesman.'],
  'show-balam': ['Workout time again. I press, you stretch.', 'Another round. I will set one up and start it.', 'Let me start the timer once more.', 'Same app, same tiger. Watch the timer.'],
  no: ['No problem. What would you like instead?', 'All right. Look around, I am here if you need me.', 'Fine by me. Just ask when you want something.', 'Sure, another time.', 'Okay. Anything else?'],
};

const written = { ...variants };
/** Projects and jobs added in the admin get an answer from what is written about them. */
derive(() => refill(variants, {
  ...storyLines,
  ...written,
  ...Object.fromEntries(addedProjects().map((project) => [addedIdOf(project.id), [[project.summary, project.about[0]].filter(Boolean).join(' ')]])),
  ...Object.fromEntries(jobs.filter(({ logo }) => !written[`at-${logo}`]).map((job) => [`at-${job.logo}`, [`At ${job.company} I was ${job.role}, ${job.dates}. ${job.highlights.slice(0, 2).join(' ')}`.trim()]])),
}));
