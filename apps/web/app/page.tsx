import { AskButton, CallButton, GoLink, ResumeButton } from '@/components/actions';
import { Buddy } from '@/components/Buddy';
import { Details } from '@/components/Details';
import { PlusIcon } from '@/components/icons';
import { Hologram } from '@/components/Hologram';
import { Living } from '@/components/Living';
import { Logo } from '@/components/Logo';
import { LoopReturn } from '@/components/LoopReturn';
import { SeeCard } from '@/components/SeeCard';
import { Strip } from '@/components/Strip';
import { Work } from '@/components/Work';
import { certifications, education, headlineNumbers, jobs, person, skills } from '@portfolio/profile';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';

export const metadata: Metadata = { description: person.intro };

export default function Portfolio() {
  return (
    <div id="site">
      <div className="wrap">
        <nav className="nav glass" aria-label="Sections">
          <GoLink className="me" href="/talk" label={`Talk to ${person.name}`}>
            <Image src="/face.jpg" alt="" width={40} height={40} />
            {person.name}
          </GoLink>
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
          <CallButton />
          <AskButton className="btn dark">Let's talk</AskButton>
        </nav>

        <main>
          <div className="hero">
            <div className="glass">
              <h1>{person.headline}</h1>
              <p>{person.intro}</p>
              <div className="row">
                <a className="btn dark" href="#work">See my work</a>
                <ResumeButton />
              </div>
            </div>
            <Hologram />
            <GoLink className="shot glass" href="/talk">
              <span className="frame">
                <Living />
              </span>
              <span className="btn">Ask me anything</span>
            </GoLink>
          </div>

          <ul className="nums glass">
            {headlineNumbers.map(([value, label]) => (
              <li key={label}><b>{value}</b>{label}</li>
            ))}
          </ul>

          <section id="work">
            <h2>Work I&apos;m proud of</h2>
            <Suspense><Work /></Suspense>
          </section>

          <section id="experience">
            <h2>Experience</h2>
            <div className="exp glass">
              {jobs.map((job, i) => (
                <details key={job.company} open={i === 0}>
                  <summary>
                    <Logo id={job.logo} />
                    <time>{job.dates}</time>
                    <span><b>{job.company}</b>{job.role}</span>
                    <PlusIcon />
                  </summary>
                  <ul>{job.highlights.map((text) => <li key={text}>{text}</li>)}</ul>
                </details>
              ))}
            </div>
          </section>

          <section id="skills">
            <h2>What I work with</h2>
            <ul className="companies glass" aria-label="Companies I have worked with">
              {jobs.map(({ company, logo }) => {
                const name = company.split(/[,(]/)[0].trim();
                return <li key={company}><SeeCard id={`at-${logo}`} className="company" label={`${name}: what I did there`}><Logo id={logo} />{name}</SeeCard></li>;
              })}
            </ul>
            <Strip label="Skill areas">
              {skills.map(({ id, name, tools }) => (
                <SeeCard key={id} id={id} className="chip glass">
                  <b>{name}</b>
                  <span>{[...tools].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tool]) => tool).join(', ')}</span>
                </SeeCard>
              ))}
            </Strip>
            <SeeCard id={skills[0].id} className="btn all">See every skill, one area at a time</SeeCard>
          </section>

          <section id="education">
            <h2>Education and certifications</h2>
            <ul className="edu">
              {education.map(({ id, title, where, years }) => (
                <li key={id}><SeeCard id={id}><b>{title}</b>{where}<br />{years}</SeeCard></li>
              ))}
            </ul>
            <ul className="skills certs">
              {certifications.map(({ id, title, issuer }) => (
                <li key={id}><SeeCard id={id}><Image src={`/badges/${id}.webp`} alt="" width={64} height={64} /><b>{title}</b>{issuer}</SeeCard></li>
              ))}
            </ul>
            <Suspense><Details /></Suspense>
          </section>

          <section id="contact">
            <div className="end glass">
              <h2>Let&apos;s talk about your team.</h2>
              <p>I&apos;m based in the US and open to relocating worldwide. Email me, or ask the AI version of me first.</p>
              <p>
                <a href={`mailto:${person.email}`}>{person.email}</a>
                <br />
                <a href={person.linkedin}>linkedin.com/in/dineshsarikonda</a>
              </p>
              <div className="row">
                <AskButton className="btn dark">Let's talk</AskButton>
                <ResumeButton />
              </div>
            </div>
          </section>
        </main>
        <LoopReturn />
      </div>
      <Buddy />
    </div>
  );
}
