import type { ReactNode } from 'react';

const icon = (children: ReactNode) =>
  function Icon() {
    return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
  };

export const MicIcon = icon(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>);
export const SendIcon = icon(<path d="M12 19V5M5 12l7-7 7 7" />);
export const OpenIcon = icon(<path d="M7 17 17 7M8 7h9v9" />);
export const DownloadIcon = icon(<path d="M12 4v11M7 11l5 5 5-5M5 20h14" />);
export const CalendarIcon = icon(<><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M8 3v4M16 3v4" /></>);
export const ClockIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const CameraIcon = icon(<><rect x="3" y="6.5" width="12" height="11" rx="2.5" /><path d="m15 10.5 6-3.500v10l-6-3.500" /></>);
export const GlobeIcon = icon(<><circle cx="12" cy="12" r="8.500" /><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17-5-5-5-12 0-17" /></>);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const MicOffIcon = icon(<path d="M9 9v2a3 3 0 0 0 5 2.2M15 10V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 4l16 16" />);
export const CallIcon = icon(<path d="M21 16.5v3a1.8 1.8 0 0 1-2 1.8A17.6 17.6 0 0 1 2.7 5 1.8 1.8 0 0 1 4.5 3h3a1.8 1.8 0 0 1 1.8 1.5c.1.9.3 1.7.6 2.5a1.8 1.8 0 0 1-.4 1.9L8.3 10.100a14 14 0 0 0 5.6 5.600l1.2-1.200a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.5 2.5.6a1.8 1.8 0 0 1 1.5 1.800z" />);
export const EndCallIcon = icon(<path d="M2.5 14.500c-.8-1-.7-2.4.2-3.3 5.2-4.9 13.4-4.9 18.6 0 .9.9 1 2.3.2 3.300l-1 1.200c-.5.6-1.3.8-2 .5l-2.3-.9c-.7-.3-1.1-.9-1.1-1.600v-1.500a11 11 0 0 0-6.2 0v1.500c0 .7-.4 1.3-1.1 1.600l-2.3.9c-.7.3-1.5.1-2-.5z" />);
export const PauseIcon = icon(<path d="M9 6v12M15 6v12" />);
export const SoundIcon = icon(<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />);
export const SoundOffIcon = icon(<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" />);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6 6 18" />);
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.500L19 7.5" />);
export const LeftIcon = icon(<path d="m14.5 6-6 6 6 6" />);
export const RightIcon = icon(<path d="m9.5 6 6 6-6 6" />);
export const ResizeIcon = icon(<path d="M20 12v8h-8M20 20l-7-7M4 12V4h8M4 4l7 7" />);
export const PhoneSizeIcon = icon(<><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>);
export const DesktopSizeIcon = icon(<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></>);
export const PlayIcon = icon(<path d="M8 5.5v13l10.500-6.500z" />);
export const StopIcon = icon(<rect x="7" y="7" width="10" height="10" rx="2" />);

/** Marks of the places to reach him. LinkedIn, X and GitHub from Bootstrap Icons (MIT), Gmail from Simple Icons (CC0). */
const mark = (size: number, d: string) =>
  function Mark() {
    return <svg className="mark" viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><path d={d} /></svg>;
  };
export const GMAIL = 'M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z';
export const GmailMark = mark(24, GMAIL);
export const LINKEDIN = 'M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z';
export const LinkedInMark = mark(16, LINKEDIN);
export const X_MARK = 'M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865z';
export const XMark = mark(16, X_MARK);
export const GITHUB = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8';
export const GitHubMark = mark(16, GITHUB);
/** YouTube's play button, in its two colours. */
export const YouTubeMark = () => <svg className="tube-mark" viewBox="0 0 28 20" aria-hidden="true"><path d="M27.4 3.1A3.500 3.500 0 0 0 24.900.6C22.700 0 14 0 14 0S5.300 0 3.100.6A3.500 3.500 0 0 0 .6 3.100C0 5.300 0 10 0 10s0 4.700.6 6.900a3.500 3.500 0 0 0 2.500 2.500C5.300 20 14 20 14 20s8.700 0 10.900-.6a3.500 3.500 0 0 0 2.500-2.500C28 14.700 28 10 28 10s0-4.700-.6-6.900z" /><path className="play" d="m11.200 14.300 7.300-4.300-7.300-4.300z" /></svg>;
export const InstagramMark = () => <svg className="insta-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.4" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r=".7" fill="currentColor" /></svg>;
export const MapIcon = icon(<path d="M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5-2v11M2.5 20h19" />);
