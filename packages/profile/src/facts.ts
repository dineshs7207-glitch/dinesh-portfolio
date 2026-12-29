import { derive } from './derive';

/** Every fact on the site and every fact the AI may use. Source: resume. What the owner saves in the admin goes over these, see content.ts. */

export interface Project {
  id: string;
  company: string;
  title: string;
  summary: string;
  stats: [value: string, label: string][];
  flow: [step: string, tech: string][];
  question: string;
  about: string[];
  did: string[];
  stack: string[];
  /** Made on his own, not for an employer. */
  own?: boolean;
  /** Like the screenshots in an app store. Files in apps/web/public/shots, made by apps/web/scripts/shots.mjs. */
  shots: Shot[];
  /** The advert made for it, first in the row like an app preview. The picture shows until it plays. */
  ad?: AdFilm;
  try: Live | Demo | App | Link;
  /** Kept, but not on the site. */
  hidden?: boolean;
}

export interface Shot {
  src: string;
  title: string;
  text: string;
  /** Held upright, in a phone. */
  phone?: boolean;
}

export interface AdFilm extends Shot {
  /** Under apps/web/public/ads. */
  film: string;
  width: number;
  height: number;
}

/** One of his own apps, running inside the page with sample data. */
export interface App {
  kind: 'app';
  /** Under apps/web/public/apps. */
  src: string;
  url: string;
  source?: string;
  image: string;
  phone?: boolean;
  hint: string;
}

/** A public website, shown running beside the project's write-up. */
export interface Live {
  kind: 'site';
  url: string;
  /** The same site at an address that allows being shown inside a page, if `url` does not (X-Frame-Options). */
  embed?: string;
  source?: string;
  image: string;
  /** A recording of the site being scrolled. */
  film?: string;
}

/** Added in the admin: a picture, and a link when it has one. */
export interface Link {
  kind: 'link';
  image: string;
  url?: string;
  source?: string;
}

/** A small working model with made-up data, for systems that belong to an employer. */
export interface Demo {
  kind: 'cases' | 'trades' | 'payments' | 'claims';
  hint: string;
}

export interface Job {
  /** The picture in apps/web/public/logos. */
  logo: string;
  dates: string;
  company: string;
  role: string;
  highlights: string[];
  /** Extra detail for the AI; not shown on the page. */
  detail: string;
  /** What the company does, for its popup. */
  about: string;
  metrics: [value: string, label: string][];
  stack: string[];
  /** The project on this page that came out of it. Empty when there is none. */
  project: string;
  hidden?: boolean;
}

export const person = {
  name: 'Dinesh Sarikonda',
  role: 'Senior Full-Stack Engineer',
  email: 'sarikondadinesh4@gmail.com',
  linkedin: 'https://www.linkedin.com/in/rdinesh89',
  x: 'https://x.com/rdinesh89',
  github: 'https://github.com/dineshs7207-glitch',
  youtube: 'https://www.youtube.com/@rdinesh89',
  instagram: 'https://www.instagram.com/rdinesh_89/',
  /** The page where people pick a time to meet him, filled in in the admin. Without it the site shows no button for it. */
  booking: undefined as string | undefined,
  headline: 'I build finance platforms and the AI that runs their paperwork.',
  intro:
    'Senior full-stack engineer with 5+ years across fintech, wealth management, public-sector finance and healthcare. React and Angular in front, Node.js and NestJS behind, on Azure, AWS and GCP.',
  greeting:
    "Hi, I'm the AI version of Dinesh. Let's talk. Type a message, or call me and we'll speak.",
};

export const suggestedQuestions = [
  'Tell me about yourself',
  'What is your tech stack?',
  'What project are you proudest of?',
  'How do you use AI in your work?',
];

export const headlineNumbers: [string, string][] = [
  ['70%', 'less manual effort on case processing'],
  ['20M+', 'financial records, indexed and tuned'],
  ['40%', 'faster portfolio lookups'],
  ['30%', 'lower cloud operating costs'],
];

export const projects: Project[] = [
  {
    id: 'betwen-us',
    own: true,
    company: 'Betwēn Us, a café in Hyderabad',
    title: 'A café website that moves as you scroll',
    summary:
      'A motion-led site with a film of a coffee being poured, a drink picker and the full 90-item menu with search and filters.',
    stats: [['90', 'menu items, searchable'], ['Two taps', 'to order, call or get directions']],
    flow: [
      ['Coffee pours as you scroll', 'GSAP, ScrollTrigger'],
      ['Pick a drink', 'React, Framer Motion'],
      ['Search the menu', 'Next.js, TypeScript'],
      ['Goes live on every push', 'GitHub Actions'],
    ],
    question: 'Tell me about the Betwēn Us café website.',
    about: [
      'Betwēn Us is a café in Kondapur, Hyderabad. The site is meant to feel like the place: calm, warm and a little playful.',
      'The motion tells the story, and the useful things stay close. Menu, ordering, calling and directions are never more than two taps away.',
    ],
    did: [
      'Tied a short coffee film to the scroll, so the visitor pours the cup.',
      'Built a drink picker with arrows, swipe and thumbnails.',
      'Built the menu page with tabs, filters, live search and links you can share.',
      'Kept it usable without motion, by keyboard and on small phones.',
      'Set up GitHub Actions to check, build and publish every change.',
    ],
    stack: ['Next.js 14', 'React 18', 'TypeScript', 'Tailwind CSS', 'GSAP', 'Lenis', 'Framer Motion', 'GitHub Actions'],
    ad: { film: '/ads/betwen-us.mp4', src: '/ads/betwen-us.webp', title: 'Something is brewing', text: 'The launch ad, 31 seconds.', width: 800, height: 800 },
    shots: [
      { src: '/shots/betwen-us-1.webp', title: 'The cup fills as you scroll', text: 'A short coffee film is tied to the page.' },
      { src: '/shots/betwen-us-2.webp', title: 'Choose your drink', text: 'Arrows, a swipe or a tap on a picture.' },
      { src: '/shots/betwen-us-3.webp', title: '90 dishes, found in a second', text: 'Search and filters on the whole menu.' },
      { src: '/shots/betwen-us-4.webp', title: 'Made for the phone too', text: 'Order, call or get directions in two taps.', phone: true },
      { src: '/shots/betwen-us-5.webp', title: 'The menu in your hand', text: 'The same search, one thumb.', phone: true },
    ],
    try: {
      kind: 'site',
      url: 'https://betweenus.dineshrevanths.tech/',
      embed: 'https://dineshs7207-glitch.github.io/BetweenUs/',
      source: 'https://github.com/dineshs7207-glitch/BetweenUs',
      image: '/projects/betwen-us.jpg',
      film: '/projects/betwen-us.mp4',
    },
  },
  {
    id: 'vialto',
    company: 'Vialto Partners',
    title: 'AI workflow automation for global mobility cases',
    summary:
      'A platform that reads questionnaires, runs the case workflow and drafts the documents, with automated retries and people approving the sensitive steps.',
    stats: [['70%', 'less manual effort'], ['60%', 'faster case processing'], ['2x', 'transaction volume']],
    flow: [
      ['Questionnaire arrives', 'REST, NestJS'],
      ['Text is extracted', 'OCR workers'],
      ['Workflow is orchestrated', 'Orkes Conductor'],
      ['Response is drafted', 'Azure OpenAI'],
      ['A person approves', 'Human in the loop'],
    ],
    question: 'Tell me about the AI workflow platform you built at Vialto Partners.',
    about: [
      'Vialto Partners handles global mobility, tax and immigration cases. Each case starts with a long questionnaire and ends with documents that have to be right.',
      'This platform runs that path. Software does the reading, routing and drafting, and a person approves the sensitive steps.',
    ],
    did: [
      'Built the workflow automation platform with Node.js, NestJS and Orkes Conductor, with automated retries.',
      'Built document pipelines that combine OCR, Azure OpenAI and backend validation.',
      'Integrated case records, with state kept consistent in PostgreSQL.',
      'Deployed on AKS with Redis and API Management, cutting operating costs by 30%.',
    ],
    stack: ['React 19', 'Next.js', 'NestJS', 'Orkes Conductor', 'Azure OpenAI', 'OCR', 'PostgreSQL', 'Kafka', 'AKS'],
    shots: [
      { src: '/shots/vialto-1.webp', title: 'Pick a case', text: 'Three made-up people, each moving country.' },
      { src: '/shots/vialto-2.webp', title: 'The software reads the form', text: 'Nobody types the details in again.' },
      { src: '/shots/vialto-3.webp', title: 'It writes, a person decides', text: 'Nothing goes out without approval.' },
      { src: '/shots/vialto-4.webp', title: 'Approved and sent', text: 'The whole case, step by step.' },
    ],
    try: { kind: 'cases', hint: 'Pick a case, run it, then approve the draft or send it back.' },
  },
  {
    id: 'betterment',
    company: 'Betterment',
    title: 'Trade validation, clearing and settlement',
    summary:
      'Domain-driven microservices for portfolio management, asset allocation and risk, with live dashboards for advisors and portfolio managers.',
    stats: [['20M+', 'records tuned'], ['40%', 'faster lookups']],
    flow: [
      ['Trade is validated', 'Node.js, NestJS'],
      ['Clearing runs as events', 'Azure Service Bus'],
      ['Ledger is reconciled', 'PostgreSQL, SQL Server'],
      ['Advisor sees it live', 'Angular, NgRx, Redis'],
    ],
    question: 'How did you make portfolio lookups 40% faster at Betterment?',
    about: [
      'Betterment is a digital wealth manager. A trade has to pass its checks, clear, settle and match the ledger before anyone can trust the number on a dashboard.',
      'I worked on the services along that path, and on the dashboards where advisors and portfolio managers see the result.',
    ],
    did: [
      'Led epics for transaction matching, settlement reconciliation and ledger balancing across custodians.',
      'Designed the microservices with Domain-Driven Design and CQRS.',
      'Cached portfolio data in Redis, which made lookups 40% faster.',
      'Tuned datasets of more than 20 million records with partitioning and composite indexes.',
      'Built anomaly detection with Azure Cognitive Services to flag suspicious transactions.',
    ],
    stack: ['Angular 15', 'NgRx', 'RxJS', 'NestJS', 'PostgreSQL', 'SQL Server', 'Redis', 'Azure Service Bus', 'Terraform'],
    shots: [
      { src: '/shots/betterment-1.webp', title: 'Every order is checked', text: 'Cash and limits, before anything moves.' },
      { src: '/shots/betterment-2.webp', title: 'A bad order stops here', text: 'With the reason, straight away.' },
      { src: '/shots/betterment-3.webp', title: 'Cleared, then settled', text: 'One step at a time.' },
      { src: '/shots/betterment-4.webp', title: 'The ledger agrees', text: 'The number an advisor has to trust.' },
    ],
    try: { kind: 'trades', hint: 'Place an order and watch it get checked, cleared and settled. Try one that is too big.' },
  },
  {
    id: 'state-of-ny',
    company: 'State of NY, Financial Services',
    title: 'Payments and treasury, moved off legacy systems',
    summary:
      'Older accounting and treasury applications rebuilt as Node.js microservices that release without downtime during peak payment periods.',
    stats: [['Zero', 'downtime releases'], ['85%+', 'test coverage'], ['25%', 'better code quality']],
    flow: [
      ['Legacy accounting apps', 'Modernized in stages'],
      ['Payment services', 'NestJS, ActiveMQ'],
      ['Staged releases', 'Jenkins, AKS'],
      ['Watched in production', 'AppDynamics'],
    ],
    question: 'How did you get zero-downtime releases for State of NY?',
    about: [
      'The accounting and treasury applications were old, and payments could not stop while they were being replaced.',
      'We moved them into Node.js microservices in stages, and released new versions while payments kept running.',
    ],
    did: [
      'Modernized accounting and treasury applications into Node.js microservices.',
      'Used ActiveMQ to decouple the payment services.',
      'Released through Docker on Azure Kubernetes Service with Jenkins and Azure DevOps pipelines.',
      'Built Angular dashboards for fund disbursements, revenue and budgets.',
      'Kept test coverage above 85%, and worked with auditors on GAAP, SOX and NIST standards.',
    ],
    stack: ['Angular', 'NestJS', 'ActiveMQ', 'Docker', 'AKS', 'Jenkins', 'Azure DevOps', 'Azure Machine Learning', 'AppDynamics'],
    shots: [
      { src: '/shots/state-of-ny-1.webp', title: 'Payments never stop', text: 'Each goes to a server that is running.' },
      { src: '/shots/state-of-ny-2.webp', title: 'One server down', text: 'The others pick up its work.' },
      { src: '/shots/state-of-ny-3.webp', title: 'A new version, live', text: 'One server at a time.' },
      { src: '/shots/state-of-ny-4.webp', title: 'Lost payments: zero', text: 'Every server on version 2.' },
    ],
    try: { kind: 'payments', hint: 'Release version 2 while payments are running. Tap a server to stop it.' },
  },
  {
    id: 'healthcare',
    company: '7Conserve IT Solutions, healthcare client',
    title: 'Member eligibility, prior authorization and claims',
    summary:
      'Enrollment, claims and provider systems brought up to date, with APIs that answer eligibility and authorization questions in real time.',
    stats: [['HIPAA', 'compliant on AWS'], ['Real-time', 'eligibility checks']],
    flow: [
      ['Member is checked', 'NestJS, PostgreSQL'],
      ['Authorization is checked', 'REST APIs'],
      ['Claim is decided', 'Node.js, Express'],
      ['Provider is notified', 'Lambda, SQS'],
    ],
    question: 'What did you build for the healthcare client?',
    about: [
      'A provider needs to know three things quickly: is this member covered, does this service need approval first, and what happened to the claim.',
      'I built APIs that answer those questions, and the dashboards that providers and care coordinators use.',
    ],
    did: [
      'Built NestJS APIs for eligibility, prior authorization and claims submission.',
      'Built responsive, accessible React dashboards for providers and care coordinators.',
      'Sent claim and eligibility updates through AWS Lambda and Amazon SQS.',
      'Ran the services on Amazon ECS with Fargate, in line with HIPAA.',
      'Tuned PostgreSQL queries, indexes and schemas to cut report latency.',
    ],
    stack: ['React', 'NestJS', 'Express', 'PostgreSQL', 'ECS Fargate', 'Lambda', 'SQS', 'S3', 'CloudWatch'],
    shots: [
      { src: '/shots/healthcare-1.webp', title: 'Is this member covered?', text: 'The answer comes back at once.' },
      { src: '/shots/healthcare-2.webp', title: 'Refused, with the reason', text: 'So the provider knows what to fix.' },
      { src: '/shots/healthcare-3.webp', title: 'Approval first', text: 'The second check turns green.' },
      { src: '/shots/healthcare-4.webp', title: 'Claim accepted', text: 'And the provider is told straight away.' },
    ],
    try: { kind: 'claims', hint: 'Choose a member and a service, then submit the claim.' },
  },
  {
    id: 'nexora',
    own: true,
    company: 'Nexora CRM',
    title: 'One place for a sales team to work',
    summary: 'A sales app for a whole team: deals, customers, schedule, invoices and reports, with follow-ups that run by themselves.',
    stats: [['18', 'open deals on the sample board'], ['7', 'work areas in one app'], ['1 tap', 'to see who still has to pay']],
    flow: [
      ['A lead comes in', 'React, TypeScript'],
      ['It moves along the board', 'Drag and drop'],
      ['Follow-ups happen by themselves', 'Automations, Node.js'],
      ['The whole team shares it', 'Supabase'],
      ['It ends as an invoice', 'Reports, export'],
    ],
    question: 'Tell me about Nexora CRM.',
    about: [
      'Nexora is a sales app I designed and built on my own. Small teams keep deals in one tool, meetings in another and invoices in a third, and something always falls in between.',
      'So this one keeps it all together. The copy here runs in your browser with made-up customers, and you can press everything.',
    ],
    did: [
      'Designed the whole interface, dark and light, for desktop and phone.',
      'Built the deal board, contacts, leads, tasks, schedule, invoices, products and reports.',
      'Built an automations builder, for work such as "when a deal is won, create the onboarding tasks".',
      'Added team members by email invitation, with Supabase for sign-in and data and a Node.js API.',
    ],
    stack: ['React', 'TypeScript', 'Vite', 'Supabase', 'Node.js'],
    ad: { film: '/ads/nexora.mp4', src: '/ads/nexora.webp', title: 'Meet Nexora', text: 'The product film, 57 seconds.', width: 1280, height: 720 },
    shots: [
      { src: '/shots/nexora-1.webp', title: 'The month at a glance', text: 'Won deals, win rate and the forecast.' },
      { src: '/shots/nexora-2.webp', title: 'Every deal on one board', text: 'Drag it along as it moves.' },
      { src: '/shots/nexora-3.webp', title: "The team's week", text: 'Calls, meetings and tasks together.' },
      { src: '/shots/nexora-4.webp', title: 'Who still has to pay', text: 'Invoices, quotes and cash flow.' },
      { src: '/shots/nexora-5.webp', title: 'Work that does itself', text: 'Follow-ups that run on their own.' },
      { src: '/shots/nexora-6.webp', title: 'Reports that explain', text: 'This quarter beside the last one.' },
    ],
    try: {
      kind: 'app',
      src: '/apps/nexora/index.html',
      url: 'https://crm.dineshrevanths.tech/',
      source: 'https://github.com/dineshs7207-glitch/NexoraCRM',
      image: '/projects/nexora.webp',
      hint: 'Sample data. The live one is by invitation.',
    },
  },
  {
    id: 'balam',
    own: true,
    company: 'Balam Fitness',
    title: 'Home workouts that keep the time for you',
    summary: 'A phone app for training at home: ready-made workouts, a timer that calls every round, streaks, badges and groups with friends.',
    stats: [['110', 'exercises, each one drawn'], ['5', 'ready-made workouts'], ['1 tap', 'to start a workout']],
    flow: [
      ['Pick a workout or build one', 'Expo, React Native'],
      ['The timer runs the rounds', 'TypeScript'],
      ['Streaks and badges add up', 'Supabase'],
      ['Friends train along', 'Groups'],
    ],
    question: 'Tell me about the Balam Fitness app.',
    about: [
      'Balam is a workout app I made for people who train at home and don\'t want to think about it. Press start, and it tells you what to do and when to rest.',
      'One code base runs on phones and in the browser, which is how you can use it right here.',
    ],
    did: [
      'Built the app once in React Native for phones and the web.',
      'Made the workout timer with rounds, reps, breaks and sounds.',
      'Added playlists, streaks, badges and groups of friends.',
      'Made it work without an account, with sign-in only for sharing.',
    ],
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase'],
    ad: { film: '/ads/balam.mp4', src: '/ads/balam.webp', title: 'No gym? No problem.', text: 'The app ad, 77 seconds.', width: 720, height: 1280, phone: true },
    shots: [
      { src: '/shots/balam-1.webp', title: 'Start with one tap', text: 'Ready-made workouts, or your own.', phone: true },
      { src: '/shots/balam-2.webp', title: '110 exercises', text: 'Each one shown, none needs a gym.', phone: true },
      { src: '/shots/balam-3.webp', title: 'It keeps the time', text: 'Rounds, reps and breaks, with sound.', phone: true },
      { src: '/shots/balam-4.webp', title: 'Every move explained', text: 'What to do, and what to look out for.', phone: true },
      { src: '/shots/balam-5.webp', title: 'See yourself improve', text: 'Streaks, minutes and badges.', phone: true },
    ],
    try: {
      kind: 'app',
      src: '/apps/balam/index.html',
      url: 'https://balam.dineshrevanths.tech/',
      image: '/projects/balam.webp',
      phone: true,
      hint: 'Sign-in is off here. What you do stays in this browser.',
    },
  },
];

/** On the home page. The rest are behind "View all projects". */
export let featured: Project[];
derive(() => (featured = projects.slice(0, 3)));

export const jobs: Job[] = [
  {
    dates: 'Jan 2026 to now',
    logo: 'vialto',
    company: 'Vialto Partners',
    role: 'Senior Full-Stack Engineer',
    highlights: [
      'Built the workflow automation platform with Node.js, NestJS and Orkes Conductor.',
      'Built document pipelines that combine OCR, Azure OpenAI and backend validation.',
      'Deployed on AKS with Redis and API Management, cutting operating costs by 30%.',
      'Handle production support with Grafana and Azure Monitor, and mentor developers through code reviews.',
      'Wrote versioned REST APIs with guards, interceptors and validation, protected by OAuth 2.0, Azure AD and roles.',
      'Built the React 19 and Next.js front end from reusable components.',
    ],
    about: 'Global mobility, tax and immigration firm with 10,000+ clients in 150+ countries.',
    metrics: [['70%', 'less manual effort'], ['60%', 'faster case processing'], ['30%', 'lower operating costs'], ['2x', 'transaction volume']],
    stack: ['React 19', 'Next.js', 'TypeScript', 'Bootstrap', 'Node.js', 'NestJS', 'Express', 'Orkes Conductor', 'Azure OpenAI', 'PostgreSQL', 'MongoDB', 'Redis', 'Kafka', 'API Management', 'Azure AD', 'AKS', 'Helm', 'GitLab CI/CD', 'SonarQube', 'Jest', 'Grafana'],
    project: 'vialto',
    detail:
      'Global mobility, tax and immigration firm. Versioned NestJS APIs with guards, interceptors and DTO validation. Background workers poll task queues and coordinate OCR and document generation. Integrated Tiger Systems case records, persisting state in PostgreSQL with transactional consistency; MongoDB with the repository pattern. React 19 and Next.js front end, with Next.js API routes in front of the microservices. OAuth 2.0, Azure AD, RBAC and SSO. Kafka messaging, Helm, GitLab CI/CD, SonarQube gates, Jest and React Testing Library.',
  },
  {
    dates: 'Nov 2024 to Jan 2026',
    logo: 'betterment',
    company: 'Betterment',
    role: 'Senior Full-Stack Engineer',
    highlights: [
      'Led epics for transaction matching, settlement reconciliation and ledger balancing across custodians.',
      'Designed microservices with Domain-Driven Design and CQRS.',
      'Built anomaly detection with Azure Cognitive Services to flag suspicious transactions.',
      'Worked with audit and compliance on SEC 17a-4 and FINRA Rule 4511.',
      'Built Angular 15 dashboards with NgRx and RxJS on live market feeds.',
      'Automated net asset values, fee accruals and reconciliation with SQL Server stored procedures.',
    ],
    about: 'Digital wealth manager with $70B+ under management and 1M+ customers.',
    metrics: [['20M+', 'records tuned'], ['40%', 'faster portfolio lookups']],
    stack: ['Angular 15', 'TypeScript 5', 'NgRx', 'RxJS', 'Bootstrap 5', 'Node.js', 'NestJS', 'PostgreSQL', 'Azure SQL', 'SQL Server 2022', 'Redis', 'Azure Service Bus', 'Azure Functions', 'Cognitive Services', 'AKS', 'Terraform', 'Azure DevOps', 'Playwright', 'Splunk'],
    project: 'betterment',
    detail:
      'Digital wealth manager. Portfolio lookups got 40% faster through Redis caching of portfolio data. Multi-tenant datasets of more than 20 million records in PostgreSQL and Azure SQL were tuned with partitioning, composite indexes and query-plan work. Risk models on Azure Functions for volatility and credit exposure. SQL Server stored procedures for NAV, fee accruals and reconciliation. Angular 15 with NgRx and RxJS for live market feeds. Terraform environments, Azure DevOps pipelines, Splunk dashboards, Jest and Playwright.',
  },
  {
    dates: 'Jul 2023 to Oct 2024',
    logo: 'state-of-ny',
    company: 'State of NY (Financial Services)',
    role: 'Full-Stack Engineer',
    highlights: [
      'Modernized accounting and treasury applications into Node.js microservices.',
      'Built Angular dashboards for fund disbursements, revenue and budgets.',
      'Built revenue forecasting and anomaly detection with Azure Machine Learning.',
      'Aligned the systems with GAAP, SOX and NIST standards alongside auditors and analysts.',
      'Released with no downtime on Kubernetes, during peak payment periods.',
      'Automated the nightly reconciliation with PowerShell and Shell scripts.',
    ],
    about: 'Public-sector finance: payment processing, treasury and revenue management.',
    metrics: [['Zero', 'downtime releases'], ['85%+', 'test coverage'], ['25%', 'better code quality']],
    stack: ['Angular 12', 'TypeScript', 'Bootstrap 4', 'Node.js', 'NestJS', 'PostgreSQL', 'SQL Server 2019', 'ActiveMQ', 'Azure Machine Learning', 'API Management', 'OAuth 2.0', 'JWT', 'Docker', 'AKS', 'Jenkins', 'Azure DevOps', 'AppDynamics', 'Mocha', 'Jasmine', 'Karma', 'PowerShell'],
    project: 'state-of-ny',
    detail:
      'Zero-downtime releases came from Docker on Azure Kubernetes Service with Jenkins and Azure DevOps pipelines. ActiveMQ decoupled the payment services. Factory and Repository patterns in NestJS. Mocha, Chai, Jasmine and Karma kept coverage above 85%. SonarQube, static analysis and peer reviews improved code quality by 25%. AppDynamics for latency and failures. OAuth 2.0 and JWT behind Azure API Management.',
  },
  {
    dates: 'Jun 2020 to Feb 2022',
    logo: '7conserve',
    company: '7Conserve IT Solutions, India',
    role: 'Full-Stack Developer',
    highlights: [
      'Modernized member enrollment, claims adjudication and provider systems for a healthcare client.',
      'Built NestJS APIs for eligibility, prior authorization and claims.',
      'Built accessible React dashboards for providers and care coordinators.',
      'Ran HIPAA-compliant services on AWS with Fargate, Lambda, SQS and S3.',
      'Tuned PostgreSQL queries, indexes and schemas, so reports came back sooner.',
      'Automated releases with AWS CodePipeline and CodeBuild.',
    ],
    about: 'Healthcare client: member enrollment, claims adjudication and provider networks.',
    metrics: [['HIPAA', 'compliant on AWS'], ['Real-time', 'eligibility checks']],
    stack: ['React', 'JavaScript (ES6)', 'Bootstrap', 'Node.js', 'NestJS', 'Express', 'PostgreSQL', 'ECS Fargate', 'Lambda', 'SQS', 'S3', 'CodePipeline', 'CodeBuild', 'CloudWatch', 'Mocha', 'Chai'],
    project: 'healthcare',
    detail:
      'Tuned PostgreSQL queries, indexes and schemas to cut report latency. AWS CodePipeline and CodeBuild for releases, CloudWatch for monitoring, Mocha and Chai for tests.',
  },
];

export interface SkillArea {
  id: string;
  name: string;
  /** The line on the card, and what the AI reads. */
  short: string;
  metrics: [value: string, label: string][];
  /** How comfortable he is with each one, from 0 to 100. His own estimate: change the numbers here. */
  tools: [name: string, level: number][];
  also: string[];
  hidden?: boolean;
}

/** The eleven groups on the resume, in its order and with its names. */
export const skills: SkillArea[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    short: 'React (up to 19), Next.js, Angular (12 to 15), TypeScript, JavaScript, NgRx, RxJS, React Query, Material UI, Bootstrap, HTML5, CSS3',
    metrics: [['React 19', 'in production'], ['Angular 12 to 15', 'on finance dashboards'], ['40%', 'faster portfolio lookups']],
    tools: [['React', 95], ['TypeScript', 95], ['JavaScript (ES6+)', 95], ['Next.js', 90], ['Angular', 88], ['HTML5 and CSS3', 92], ['NgRx and RxJS', 85], ['React Query', 85], ['Bootstrap', 88], ['Material UI', 84]],
    also: ['Tailwind CSS and GSAP, on the café site'],
  },
  {
    id: 'backend',
    name: 'Backend',
    short: 'Node.js, NestJS, Express, REST APIs, API versioning, middleware, background workers, WebSockets, Swagger and OpenAPI',
    metrics: [['4 of 4', 'jobs on Node.js and NestJS'], ['70%', 'less manual effort'], ['2x', 'transaction volume']],
    tools: [['Node.js', 95], ['NestJS', 95], ['REST APIs', 95], ['Express', 90], ['API versioning', 90], ['Swagger and OpenAPI', 90], ['Background workers', 88], ['WebSockets', 80]],
    also: ['Middleware', 'Guards and interceptors', 'DTO validation'],
  },
  {
    id: 'architecture',
    name: 'Architecture',
    short: 'Microservices, Domain-Driven Design, CQRS, event-driven design, Clean Architecture, SOLID',
    metrics: [['Zero', 'downtime releases'], ['30%', 'lower operating costs']],
    tools: [['Microservices', 93], ['SOLID principles', 92], ['Event-driven design', 90], ['Clean Architecture', 88], ['Domain-Driven Design', 85], ['CQRS', 82]],
    also: ['Repository and Factory patterns', 'Dependency injection', 'Design reviews'],
  },
  {
    id: 'ai',
    name: 'AI and automation',
    short: 'Azure OpenAI, generative AI document pipelines, OCR, Orkes Conductor, Azure Cognitive Services, Azure Machine Learning',
    metrics: [['70%', 'less manual effort'], ['60%', 'faster case processing']],
    tools: [['Azure OpenAI', 90], ['AI document pipelines', 90], ['Orkes Conductor', 88], ['OCR', 85], ['Azure Cognitive Services', 78], ['Azure Machine Learning', 75]],
    also: ['Anomaly detection', 'Revenue forecasting', 'People approving the sensitive steps'],
  },
  {
    id: 'data',
    name: 'Databases and caching',
    short: 'PostgreSQL, MongoDB, SQL Server, Azure SQL Database, Redis, schema design, indexing, query tuning, stored procedures',
    metrics: [['20M+', 'records indexed and tuned'], ['40%', 'faster lookups with Redis']],
    tools: [['PostgreSQL', 93], ['Redis', 88], ['SQL Server', 85], ['Azure SQL Database', 85], ['MongoDB', 82]],
    also: ['Schema design', 'Indexing and partitioning', 'Query tuning', 'Stored procedures'],
  },
  {
    id: 'messaging',
    name: 'Messaging',
    short: 'Apache Kafka, Azure Service Bus, ActiveMQ, Amazon SQS',
    metrics: [['4 of 4', 'jobs with a message broker'], ['2x', 'transaction volume']],
    tools: [['Azure Service Bus', 85], ['Apache Kafka', 80], ['ActiveMQ', 78], ['Amazon SQS', 78]],
    also: ['Settlement confirmations', 'Claim status updates'],
  },
  {
    id: 'cloud',
    name: 'Cloud',
    short: 'Azure (AKS, API Management, Functions, OpenAI, Storage, Monitor), AWS (ECS Fargate, Lambda, S3, SQS, CloudWatch, CodePipeline), Google Cloud (GKE, Cloud Run, Cloud Functions, Pub/Sub, Cloud SQL, IAM)',
    metrics: [['30%', 'lower cloud costs'], ['3', 'cloud certifications']],
    tools: [['Azure', 93], ['Azure Kubernetes Service', 87], ['Azure API Management', 85], ['Azure Functions', 84], ['AWS', 80], ['AWS Lambda and Fargate', 80], ['Google Cloud', 75]],
    also: ['Azure Storage and Monitor', 'Amazon S3 and CloudWatch', 'GKE, Cloud Run, Pub/Sub, Cloud SQL'],
  },
  {
    id: 'devops',
    name: 'DevOps',
    short: 'Docker, Kubernetes, Helm, Terraform, GitLab CI/CD, Azure DevOps, Jenkins, GitHub Actions',
    metrics: [['Zero', 'downtime releases'], ['4 of 4', 'jobs with automated releases']],
    tools: [['Docker', 92], ['Azure DevOps', 88], ['Kubernetes', 87], ['GitLab CI/CD', 84], ['Helm', 82], ['GitHub Actions', 82], ['Terraform', 80], ['Jenkins', 80]],
    also: ['AWS CodePipeline and CodeBuild', 'Security scanning in the pipeline'],
  },
  {
    id: 'security',
    name: 'Security and compliance',
    short: 'OAuth 2.0, JWT, OpenID Connect, Azure AD, RBAC, SSO, PCI DSS, SOX, SEC 17a-4, FINRA, HIPAA',
    metrics: [['SOX', 'public finance'], ['FINRA', 'wealth management'], ['HIPAA', 'healthcare']],
    tools: [['OAuth 2.0 and JWT', 92], ['Azure AD, RBAC, SSO', 90], ['OpenID Connect', 86], ['SEC 17a-4 and FINRA', 82], ['SOX', 82], ['HIPAA', 82], ['PCI DSS', 80]],
    also: ['GAAP', 'NIST', 'HITECH', 'OWASP'],
  },
  {
    id: 'testing',
    name: 'Testing and quality',
    short: 'Jest, React Testing Library, Playwright, Mocha, Chai, Jasmine, Karma, Postman, SonarQube',
    metrics: [['85%+', 'test coverage'], ['25%', 'better code quality']],
    tools: [['Jest', 92], ['Postman', 90], ['React Testing Library', 88], ['SonarQube', 88], ['Playwright', 85], ['Mocha and Chai', 85], ['Jasmine and Karma', 80]],
    also: ['Quality gates in CI', 'Peer reviews'],
  },
  {
    id: 'observability',
    name: 'Observability and tools',
    short: 'Grafana, Azure Monitor, Splunk, AppDynamics, CloudWatch, PowerShell, Python, Git, JIRA, Confluence, Agile Scrum',
    metrics: [['5', 'monitoring tools'], ['4 of 4', 'jobs, watched in production']],
    tools: [['Git', 92], ['JIRA and Confluence', 90], ['Azure Monitor', 86], ['Grafana', 85], ['Splunk', 82], ['PowerShell', 82], ['AppDynamics', 80], ['Amazon CloudWatch', 80], ['Python', 72]],
    also: ['Agile Scrum and Kanban', 'Production support', 'Root-cause analysis'],
  },
];

export interface Degree {
  id: string;
  title: string;
  where: string;
  years: string;
  hidden?: boolean;
}

export const education: Degree[] = [
  { id: 'masters', title: "Master's in Computer Science and Information Technology", where: 'Sacred Heart University, Fairfield, Connecticut', years: '2022 to 2023' },
  { id: 'bachelors', title: "Bachelor's in Computer Science and Engineering", where: 'SRM University, Chennai, India', years: '2016 to 2020' },
];

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  covers: string[];
  link: string;
  /** Its badge, when it isn't one of those in apps/web/public/badges. */
  image?: string;
  hidden?: boolean;
}

export const certifications: Certificate[] = [
  {
    id: 'azure',
    title: 'Azure Solutions Architect Expert',
    issuer: 'Microsoft Certified',
    covers: ['Identity, governance and monitoring', 'Data storage', 'Business continuity', 'Infrastructure'],
    link: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-solutions-architect/',
  },
  {
    id: 'aws',
    title: 'AWS Certified AI Practitioner',
    issuer: 'Amazon Web Services',
    covers: ['AI and machine learning basics', 'Generative AI and foundation models', 'Responsible AI', 'Security and governance'],
    link: 'https://aws.amazon.com/certification/certified-ai-practitioner/',
  },
  {
    id: 'gcp',
    title: 'Professional Cloud Architect',
    issuer: 'Google Cloud Certified',
    covers: ['Designing cloud architecture', 'Provisioning infrastructure', 'Security and compliance', 'Reliability and operations'],
    link: 'https://cloud.google.com/learn/certification/cloud-architect',
  },
];
