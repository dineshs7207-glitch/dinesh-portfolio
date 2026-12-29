'use client';
import { certifications, education, jobs, projects, skills, websites } from '@portfolio/profile';
import { useState } from 'react';
import { ask, nameOf, problem, stay, when, type Visitor } from '@/lib/admin';

export const projectName = (id: string) => [...projects, ...websites].find((project) => project.id === id)?.company ?? nameOf(id);
const thing = (id: string) => skills.find((item) => item.id === id)?.name ?? [...education, ...certifications].find((item) => item.id === id)?.title ?? jobs.find(({ logo }) => id === `at-${logo}`)?.company ?? nameOf(id);
const did = (kind: string, name: string) => {
  switch (kind) {
    case 'page': return name === 'home' ? 'Opened your home page' : name === 'projects' ? 'Opened the page with all projects' : name === 'videos' ? 'Opened the page with your videos' : name === 'talk' ? 'Opened the talk page' : `Opened ${name}`;
    case 'project': return `Opened ${projectName(name)}`;
    case 'see': return `Looked at ${thing(name)}`;
    case 'call': return 'Called your visitor bot';
    case 'chat': return 'Wrote to your visitor bot';
    case 'resume': return 'Opened your resume';
    case 'email': return 'Tapped your email address';
    case 'booking': return 'Opened your booking page';
    case 'video': return 'Watched one of your videos';
    default: return `Went to your ${({ linkedin: 'LinkedIn', x: 'X', github: 'GitHub', youtube: 'YouTube channel', instagram: 'Instagram' } as Record<string, string>)[kind] ?? kind}`;
  }
};
export const reachedName = (kind: string) => ({ call: 'Called your visitor bot', chat: 'Wrote to your visitor bot', resume: 'Opened your resume', email: 'Tapped your email address', booking: 'Opened your booking page', linkedin: 'Went to your LinkedIn', x: 'Went to your X', github: 'Went to GitHub', youtube: 'Went to your YouTube channel', instagram: 'Went to your Instagram', video: 'Watched a video' })[kind] ?? kind;

/** One visit. Pressed, it tells what they did, step by step. */
export function VisitRow({ visit }: { visit: Visitor }) {
  const [steps, setSteps] = useState<{ kind: string; name: string; at: string }[]>();
  const [open, setOpen] = useState(false);
  const [wrong, setWrong] = useState('');
  const toggle = () => {
    setOpen(!open);
    if (!open) ask<{ kind: string; name: string; at: string }[]>(`visits/${visit.id}`).then(setSteps, (error) => setWrong(problem(error)));
  };
  const who = visit.label ? nameOf(visit.label) : visit.place;
  return (
    <li className="visit" data-here={visit.here}>
      <button type="button" aria-expanded={open} onClick={toggle}>
        <span><b>{who}</b><small>{[visit.label && visit.place, visit.source, `${visit.browser} on ${visit.device}`].filter(Boolean).join(', ')}</small></span>
        <span className="end"><em>{visit.here ? 'here now' : when(visit.at)}</em><small>{stay(visit.seconds)}</small></span>
      </button>
      {visit.projects.length > 0 && !open && <small className="opened">Opened {visit.projects.map(projectName).join(', ')}</small>}
      {open && (wrong ? <p className="quiet">{wrong}</p> : !steps ? <p className="quiet">One moment.</p> : (
        <ol className="steps">{steps.map(({ kind, name, at }, i) => <li key={i}><time>{new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>{did(kind, name)}</li>)}</ol>
      ))}
    </li>
  );
}
