import { AskButton, BookButton, CallButton, GoLink, ResumeButton } from '@/components/actions';
import { Badge } from '@/components/Badge';
import { Billboard } from '@/components/Billboard';
import { BusinessCard } from '@/components/BusinessCard';
import { Buddy } from '@/components/Buddy';
import { Details } from '@/components/Details';
import { GitHubMark, InstagramMark, GmailMark, LINKEDIN, LinkedInMark, MapIcon, PlusIcon, XMark, YouTubeMark } from '@/components/icons';
import { Hologram } from '@/components/Hologram';
import { Logo } from '@/components/Logo';
import { LoopReturn } from '@/components/LoopReturn';
import { MeLink } from '@/components/MeLink';
import { Qr } from '@/components/Qr';
import { SeeCard } from '@/components/SeeCard';
import { Strip } from '@/components/Strip';
import { Videos } from '@/components/Videos';
import { Websites } from '@/components/Websites';
import { Work } from '@/components/Work';
import { certifications, education, jobs, mixed, numbersToShow, person, skills, websites } from '@portfolio/profile';
import { loadContent } from '@/lib/content';
import { newSeed } from '@/lib/seed';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  return { description: person.intro };
}

export default async function Portfolio() {
  await loadContent();
  const seed = newSeed();
  return (
    <div id="site">
      <div className="wrap">
        <nav className="nav glass" aria-label="Sections">
          <MeLink hint />
          <GoLink className="to-city" href="/city" label="See my portfolio as a city"><MapIcon /><span>City</span></GoLink>
          <a href="#work">Work</a>
          {websites.length > 0 && <a href="#websites">Websites</a>}
          <a href="#videos">Videos</a>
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
            <div className="shot glass">
              <div className="frame"><Billboard seed={seed} /></div>
            </div>
          </div>

          <ul className="nums glass">
            {mixed(numbersToShow, seed).slice(0, 4).map(([value, label]) => (
              <li key={label}><b>{value}</b>{label}</li>
            ))}
          </ul>

          <section id="work">
            <Suspense><Work seed={seed} /></Suspense>
          </section>

          {websites.length > 0 && (
            <section id="websites">
              <Suspense><Websites seed={seed} /></Suspense>
            </section>
          )}

          <section id="videos">
            <Suspense><Videos /></Suspense>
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
              {certifications.map((item) => (
                <li key={item.id}><SeeCard id={item.id}><Badge item={item} size={64} /><b>{item.title}</b>{item.issuer}</SeeCard></li>
              ))}
            </ul>
            <Suspense><Details /></Suspense>
          </section>

          {/* On a phone the banners come last: at the top they would push him off the first screen. */}
          <div className="shot glass low">
            <div className="frame"><Billboard seed={seed} /></div>
          </div>

          <section id="contact">
            <div className="end glass">
              <div className="say">
              <h2>Let&apos;s talk about your team.</h2>
              <p>I&apos;m based in the US and open to relocating worldwide. {person.booking ? 'Email me, pick a time to meet, or ask the AI version of me first.' : 'Email me, or ask the AI version of me first.'}</p>
              <ul className="reach">
                <li><a data-at="gmail" href={`mailto:${person.email}`}><i><GmailMark /></i><span><b>Email</b>{person.email}</span></a></li>
                <li><a data-at="linkedin" href={person.linkedin}><i><LinkedInMark /></i><span><b>LinkedIn</b>{person.linkedin.replace(/.*linkedin\.com\//, '')}</span></a></li>
                <li><a data-at="x" href={person.x}><i><XMark /></i><span><b>X</b>{person.x.replace('https://x.com/', '@')}</span></a></li>
                <li><a data-at="github" href={person.github}><i><GitHubMark /></i><span><b>GitHub</b>{person.github.replace('https://github.com/', '')}</span></a></li>
                <li><a data-at="youtube" href={person.youtube} target="_blank" rel="noreferrer"><i><YouTubeMark /></i><span><b>YouTube</b>{person.youtube.replace(/.*youtube\.com\//, '')}</span></a></li>
                <li><a data-at="instagram" href={person.instagram} target="_blank" rel="noreferrer"><i><InstagramMark /></i><span><b>Instagram</b>{person.instagram.replace(/.*instagram\.com\/([^/]+).*/, '@$1')}</span></a></li>
              </ul>
              <div className="row">
                <BookButton />
                <AskButton className={person.booking ? 'btn' : 'btn dark'}>Let's talk</AskButton>
                <ResumeButton />
              </div>
              </div>
              <div className="cards">
                <BusinessCard />
                <p className="hint">Drag it, or tap to turn it over.</p>
                <a className="scan" data-at="linkedin" href={person.linkedin} aria-label="Scan or tap to open my LinkedIn"><Qr text={person.linkedin} mark={LINKEDIN} /><b>Scan to connect on LinkedIn</b></a>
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
