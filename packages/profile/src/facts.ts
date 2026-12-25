/** Every fact on the site and every fact the AI may use. Edit here only. Source: resume. */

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
  try: Live | Demo;
}

/** A public website, shown running beside the project's write-up. */
export interface Live {
  kind: 'site';
  url: string;
  source: string;
  image: string;
  /** A recording of the site being scrolled. */
  film: string;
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
}

export const person = {
  name: 'Dinesh Sarikonda',
  role: 'Senior Full-Stack Engineer',
  email: 'Dinesh.work009@gmail.com',
  linkedin: 'https://www.linkedin.com/in/dineshsarikonda',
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
    try: {
      kind: 'site',
      url: 'https://dineshs7207-glitch.github.io/BetweenUs/',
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
    try: { kind: 'claims', hint: 'Choose a member and a service, then submit the claim.' },
  },
];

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
    ],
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
    ],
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
    ],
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
    ],
    detail:
      'Tuned PostgreSQL queries, indexes and schemas to cut report latency. AWS CodePipeline and CodeBuild for releases, CloudWatch for monitoring, Mocha and Chai for tests.',
  },
];

/** The places a skill was used. Letters keep the lists below short: V Vialto, B Betterment, N State of NY, C 7Conserve, W the cafe website. */
export const usedAt = [
  { code: 'V', name: 'Vialto Partners', logo: 'vialto' },
  { code: 'B', name: 'Betterment', logo: 'betterment' },
  { code: 'N', name: 'State of NY', logo: 'state-of-ny' },
  { code: 'C', name: '7Conserve', logo: '7conserve' },
  { code: 'W', name: 'Café website', logo: 'betwen-us' },
];

export interface SkillArea {
  id: string;
  name: string;
  /** The line on the card, and what the AI reads. */
  short: string;
  metrics: [value: string, label: string][];
  /** Taken from the tech stack of each job on the resume. */
  tools: [name: string, usedAt: string][];
  also: string[];
}

export const skills: SkillArea[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    short: 'React (up to 19), Next.js, Angular 12 to 15, TypeScript, NgRx, RxJS, React Query, Material UI',
    metrics: [['React 19', 'in production at Vialto'], ['Angular 12 to 15', 'on finance dashboards'], ['40%', 'faster portfolio lookups']],
    tools: [['React', 'VCW'], ['Next.js', 'VW'], ['Angular', 'BN'], ['TypeScript', 'VBNW'], ['JavaScript (ES6+)', 'C'], ['NgRx and RxJS', 'B'], ['Bootstrap', 'VBNC'], ['Tailwind, GSAP', 'W']],
    also: ['React Query', 'Material UI', 'HTML5', 'CSS3'],
  },
  {
    id: 'backend',
    name: 'Backend',
    short: 'Node.js, NestJS, Express, REST APIs, WebSockets, background workers, OpenAPI',
    metrics: [['4 of 4', 'jobs on Node.js and NestJS'], ['70%', 'less manual effort'], ['2x', 'transaction volume']],
    tools: [['Node.js', 'VBNC'], ['NestJS', 'VBNC'], ['Express', 'VBNC'], ['REST APIs', 'VBNC'], ['Azure API Management', 'VBN'], ['Background workers', 'V']],
    also: ['WebSockets', 'Swagger and OpenAPI', 'API versioning'],
  },
  {
    id: 'ai',
    name: 'AI and automation',
    short: 'Azure OpenAI, document pipelines, OCR, Orkes Conductor, Azure Machine Learning, Cognitive Services',
    metrics: [['70%', 'less manual effort'], ['60%', 'faster case processing']],
    tools: [['Azure OpenAI', 'V'], ['OCR pipelines', 'V'], ['Orkes Conductor', 'V'], ['Azure Cognitive Services', 'B'], ['Azure Machine Learning', 'N']],
    also: ['People approving the sensitive steps'],
  },
  {
    id: 'architecture',
    name: 'Architecture',
    short: 'Microservices, Domain-Driven Design, CQRS, event-driven design, Clean Architecture',
    metrics: [['Zero', 'downtime releases'], ['30%', 'lower operating costs']],
    tools: [['Microservices', 'VBNC'], ['Event-driven design', 'VBNC'], ['Domain-Driven Design', 'B'], ['CQRS', 'B'], ['Clean Architecture', 'V'], ['SOLID principles', 'VN'], ['Repository pattern', 'VNC']],
    also: ['Design reviews'],
  },
  {
    id: 'data',
    name: 'Data and messaging',
    short: 'PostgreSQL, MongoDB, SQL Server, Redis, Kafka, Azure Service Bus, ActiveMQ, SQS',
    metrics: [['20M+', 'records indexed and tuned'], ['40%', 'faster lookups with Redis']],
    tools: [['PostgreSQL', 'VBNC'], ['SQL Server', 'BN'], ['MongoDB', 'V'], ['Redis', 'VB'], ['Apache Kafka', 'V'], ['Azure Service Bus', 'B'], ['ActiveMQ', 'N'], ['Amazon SQS', 'C']],
    also: ['Schema design', 'Query tuning', 'Stored procedures'],
  },
  {
    id: 'cloud',
    name: 'Cloud and DevOps',
    short: 'Azure, AWS and GCP, Docker, Kubernetes, Helm, Terraform, GitLab CI/CD, Azure DevOps, Jenkins',
    metrics: [['30%', 'lower cloud costs'], ['Zero', 'downtime releases'], ['3', 'cloud certifications']],
    tools: [['Azure', 'VBN'], ['AWS', 'C'], ['Docker', 'VBN'], ['Kubernetes (AKS)', 'VBN'], ['Azure DevOps', 'VBN'], ['Helm, GitLab CI/CD', 'V'], ['Terraform', 'B'], ['Jenkins', 'N'], ['GitHub Actions', 'W']],
    also: ['Google Cloud (certified)'],
  },
  {
    id: 'security',
    name: 'Security and compliance',
    short: 'OAuth 2.0, JWT, OpenID Connect, RBAC, SSO, PCI DSS, SOX, FINRA, HIPAA',
    metrics: [['SOX', 'State of NY'], ['FINRA', 'Betterment'], ['HIPAA', 'healthcare']],
    tools: [['OAuth 2.0', 'VBN'], ['JWT', 'N'], ['Azure AD, RBAC, SSO', 'V'], ['PCI DSS', 'B'], ['SEC 17a-4, FINRA 4511', 'B'], ['SOX, GAAP, NIST', 'N'], ['HIPAA', 'C']],
    also: ['OpenID Connect'],
  },
  {
    id: 'testing',
    name: 'Testing',
    short: 'Jest, React Testing Library, Playwright, Mocha, Jasmine, Postman, SonarQube',
    metrics: [['85%+', 'test coverage'], ['25%', 'better code quality']],
    tools: [['Jest', 'VB'], ['React Testing Library', 'V'], ['Playwright', 'B'], ['Mocha and Chai', 'NC'], ['Jasmine and Karma', 'N'], ['Postman', 'V'], ['SonarQube', 'VBN']],
    also: ['Quality gates in CI'],
  },
  {
    id: 'observability',
    name: 'Observability',
    short: 'Grafana, Azure Monitor, Splunk, AppDynamics, CloudWatch',
    metrics: [['5', 'monitoring tools'], ['4 of 4', 'jobs, watched in production']],
    tools: [['Grafana', 'V'], ['Azure Monitor', 'V'], ['Splunk', 'B'], ['AppDynamics', 'N'], ['Amazon CloudWatch', 'C']],
    also: ['Production support', 'Root-cause analysis'],
  },
];

export interface Degree {
  id: 'masters' | 'bachelors';
  title: string;
  where: string;
  years: string;
}

export const education: Degree[] = [
  { id: 'masters', title: "Master's in Computer Science and Information Technology", where: 'Sacred Heart University, Fairfield, Connecticut', years: '2022 to 2023' },
  { id: 'bachelors', title: "Bachelor's in Computer Science and Engineering", where: 'SRM University, Chennai, India', years: '2016 to 2020' },
];

export interface Certificate {
  id: 'azure' | 'aws' | 'gcp';
  title: string;
  issuer: string;
  covers: string[];
  link: string;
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
