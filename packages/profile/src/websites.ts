import type { Project } from './facts';

/**
 * Sample websites, one for each type of business, so that a client can point at one and say "in this format". The
 * businesses are made up, and the name says that it is a sample. Shown like a project, but never told as one: they are
 * not in `projects`. More can be added in the admin, or here, with pictures from `node scripts/shots.mjs <id>` in apps/web.
 */
export const websites: Project[] = [
  {
    id: 'dentist',
    own: true,
    company: 'Tidewell Dental, a sample website for a dentist',
    title: 'A dentist website where the teeth straighten as you scroll',
    summary: 'A one-page site around a 3D set of teeth, with prices, answers to common questions and a way to book.',
    stats: [['3D', 'teeth to turn and compare'], ['One page', 'from first look to booking']],
    flow: [
      ['Teeth straighten as you scroll', 'Three.js'],
      ['Compare before and after', 'JavaScript'],
      ['See prices, team and answers', 'HTML, CSS'],
      ['Pick a time and book', 'JavaScript'],
    ],
    question: 'I want a website like Tidewell Dental.',
    about: [
      'Tidewell Dental is a made-up practice. This is a sample, to show what a website for a dentist can look like.',
      'It is friendly instead of clinical: big round letters, one bright color, and the price agreed before anything starts. The name, colors, words and photos all change to fit your business.',
    ],
    did: [
      'Modelled a full set of 3D teeth that lines up while the visitor scrolls.',
      'Built a line to drag across the teeth, to compare the first day with month nine.',
      'Put prices, the first visit, the team, questions and booking on one page.',
      'Made it fit phones, tablets and computers.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Three.js'],
    shots: [
      { src: '/shots/dentist-1.webp', title: 'The first look', text: 'One color, one sentence and the teeth.' },
      { src: '/shots/dentist-2.webp', title: 'The aligner goes on', text: 'The teeth line up while you scroll.' },
      { src: '/shots/dentist-3.webp', title: 'Prices in the open', text: 'Agreed before anything starts.' },
      { src: '/shots/dentist-4.webp', title: 'Made for the phone too', text: 'The same 3D teeth, one thumb.', phone: true },
      { src: '/shots/dentist-5.webp', title: 'Prices in your hand', text: 'Easy to read on a small screen.', phone: true },
    ],
    try: { kind: 'site', url: 'https://samples.dineshrevanths.tech/dentist/', image: '/projects/dentist.webp' },
  },
  {
    id: 'law-firm',
    own: true,
    company: 'Pennyweight Law, a sample website for a law firm',
    title: 'A law firm website where your case tips the scales',
    summary: 'Brass 3D scales tip toward the client as loose papers become one clear case file. Fees and a free call are easy to find.',
    stats: [['3D', 'scales that weigh your case'], ['5 areas', 'of law, each with its price']],
    flow: [
      ['Papers become a case file as you scroll', 'Three.js'],
      ['Weigh up your own case', 'JavaScript'],
      ['See fees, lawyers and answers', 'HTML, CSS'],
      ['Book a free call', 'JavaScript'],
    ],
    question: 'I want a website like Pennyweight Law.',
    about: [
      'Pennyweight Law is a made-up firm. This is a sample, to show what a website for a law firm can look like.',
      'It is plain-spoken instead of stiff: bottle green, brass and the pink tape that ties up legal papers. The name, colors, words and pictures all change to fit your business.',
    ],
    did: [
      'Modelled brass 3D scales that tip while the visitor scrolls.',
      'Built a part where visitors tap what they already have, and see how ready their case is.',
      'Put fees, lawyers, questions and booking a call on one page.',
      'Made it fit phones, tablets and computers.',
    ],
    stack: ['HTML', 'CSS', 'JavaScript', 'Three.js'],
    shots: [
      { src: '/shots/law-firm-1.webp', title: 'The first look', text: 'The other side weighs more, for now.' },
      { src: '/shots/law-firm-2.webp', title: 'The case tips the scales', text: 'Loose papers become one clear file.' },
      { src: '/shots/law-firm-3.webp', title: 'Fees up front', text: 'A price for every kind of case.' },
      { src: '/shots/law-firm-4.webp', title: 'Made for the phone too', text: 'The same 3D scales, one thumb.', phone: true },
      { src: '/shots/law-firm-5.webp', title: 'Fees in your hand', text: 'Easy to read on a small screen.', phone: true },
    ],
    try: { kind: 'site', url: 'https://samples.dineshrevanths.tech/law-firm/', image: '/projects/law-firm.webp' },
  },
];
