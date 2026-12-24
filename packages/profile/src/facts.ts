/** Every fact on the site and every fact the AI may use. Edit here only. Source: resume. */

export interface Project {
  id: string;
  company: string;
  title: string;
  summary: string;
  stats: [value: string, label: string][];
  flow: [step: string, tech: string][];
  question: string;
}

export interface Job {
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
    "Hello, I'm the AI version of Dinesh. Ask me any interview question, or open my portfolio to see the full work.",
};

export const suggestedQuestions = [
  'Tell me about yourself',
  'What is your tech stack?',
  'What project are you proudest of?',
  'Why should we hire you?',
];

export const headlineNumbers: [string, string][] = [
  ['70%', 'less manual effort on case processing'],
  ['20M+', 'financial records, indexed and tuned'],
  ['40%', 'faster portfolio lookups'],
  ['30%', 'lower cloud operating costs'],
];

export const projects: Project[] = [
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
  },
];

export const jobs: Job[] = [
  {
    dates: 'Jan 2026 to now',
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

export const skills: [string, string][] = [
  ['Frontend', 'React (up to 19), Next.js, Angular 12 to 15, TypeScript, NgRx, RxJS, React Query, Material UI'],
  ['Backend', 'Node.js, NestJS, Express, REST APIs, WebSockets, background workers, OpenAPI'],
  ['AI and automation', 'Azure OpenAI, document pipelines, OCR, Orkes Conductor, Azure Machine Learning, Cognitive Services'],
  ['Architecture', 'Microservices, Domain-Driven Design, CQRS, event-driven design, Clean Architecture'],
  ['Data and messaging', 'PostgreSQL, MongoDB, SQL Server, Redis, Kafka, Azure Service Bus, ActiveMQ, SQS'],
  ['Cloud and DevOps', 'Azure, AWS and GCP, Docker, Kubernetes, Helm, Terraform, GitLab CI/CD, Azure DevOps, Jenkins'],
  ['Security and compliance', 'OAuth 2.0, JWT, OpenID Connect, RBAC, SSO, PCI DSS, SOX, FINRA, HIPAA'],
  ['Testing', 'Jest, React Testing Library, Playwright, Mocha, Jasmine, Postman, SonarQube'],
  ['Observability', 'Grafana, Azure Monitor, Splunk, AppDynamics, CloudWatch'],
];

export const education: [string, string][] = [
  ["Master's, Computer Science and Information Technology", 'Sacred Heart University, Fairfield, Connecticut. 2022 to 2023'],
  ["Bachelor's, Computer Science and Engineering", 'SRM University, Chennai, India. 2016 to 2020'],
];

export const certifications: [string, string][] = [
  ['Azure Solutions Architect Expert', 'Microsoft Certified'],
  ['AWS Certified AI Practitioner', 'Amazon Web Services'],
  ['Professional Cloud Architect', 'Google Cloud Certified'],
];
