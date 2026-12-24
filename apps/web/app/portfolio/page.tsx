import { DownloadIcon, PlusIcon } from '@/components/icons';
import { certifications, education, headlineNumbers, jobs, person, projects, skills } from '@portfolio/profile';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Portfolio', description: person.intro };

const ResumeButton = () => (
  <a className="btn" href="/resume.pdf" download="Dinesh-Sarikonda-Resume.pdf">
    Download resume <DownloadIcon />
  </a>
);

export default function Portfolio() {
  return (
    <div id="site">
      <div className="wrap">
        <nav className="nav glass" aria-label="Sections">
          <Link className="me" href="/portfolio">
            <Image src="/face.jpg" alt="" width={40} height={40} />
            {person.name}
          </Link>
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
          <Link className="btn dark" href="/">Talk to me</Link>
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
            <Link className="shot glass" href="/">
              <div>
                <Image src="/room.jpg" alt={`${person.name} seated on a white sofa`} fill priority sizes="(max-width: 860px) 100vw, 600px" />
              </div>
              <span className="btn">Ask me anything</span>
            </Link>
          </div>

          <ul className="nums glass">
            {headlineNumbers.map(([value, label]) => (
              <li key={label}><b>{value}</b>{label}</li>
            ))}
          </ul>

          <section id="work">
            <h2>Work I&apos;m proud of</h2>
            {projects.map((project) => (
              <article className="job glass" key={project.id}>
                <div>
                  <small>{project.company}</small>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                  <div className="stat">
                    {project.stats.map(([value, label]) => (
                      <div key={label}><b>{value}</b>{label}</div>
                    ))}
                  </div>
                  <div className="row">
                    <Link className="btn" href={`/?ask=${project.id}`}>Ask me about this</Link>
                  </div>
                </div>
                <ul className="flow">
                  {project.flow.map(([step, tech]) => (
                    <li key={step}>{step}<span>{tech}</span></li>
                  ))}
                </ul>
              </article>
            ))}
          </section>

          <section id="experience">
            <h2>Experience</h2>
            <div className="exp glass">
              {jobs.map((job, i) => (
                <details key={job.company} open={i === 0}>
                  <summary>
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
            <ul className="skills">
              {skills.map(([area, list]) => (
                <li className="glass" key={area}><h3>{area}</h3><p>{list}</p></li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Education and certifications</h2>
            <div className="edu">
              {[education, certifications].map((group, i) => (
                <div className="glass" key={i}>
                  {group.map(([title, where]) => (
                    <div key={title}><h3>{title}</h3><p>{where}</p></div>
                  ))}
                </div>
              ))}
            </div>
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
                <Link className="btn dark" href="/">Talk to me</Link>
                <ResumeButton />
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
