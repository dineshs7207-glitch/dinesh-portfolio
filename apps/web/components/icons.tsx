import type { ReactNode } from 'react';

const icon = (children: ReactNode) =>
  function Icon() {
    return <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
  };

export const MicIcon = icon(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>);
export const SendIcon = icon(<path d="M12 19V5M5 12l7-7 7 7" />);
export const OpenIcon = icon(<path d="M7 17 17 7M8 7h9v9" />);
export const DownloadIcon = icon(<path d="M12 4v11M7 11l5 5 5-5M5 20h14" />);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const MicOffIcon = icon(<path d="M9 9v2a3 3 0 0 0 5 2.2M15 10V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 4l16 16" />);
export const CallIcon = icon(<path d="M21 16.5v3a1.8 1.8 0 0 1-2 1.8A17.6 17.6 0 0 1 2.7 5 1.8 1.8 0 0 1 4.5 3h3a1.8 1.8 0 0 1 1.8 1.5c.1.9.3 1.7.6 2.5a1.8 1.8 0 0 1-.4 1.9L8.3 10.100a14 14 0 0 0 5.6 5.600l1.2-1.200a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.5 2.5.6a1.8 1.8 0 0 1 1.5 1.800z" />);
export const EndCallIcon = icon(<path d="M2.5 14.500c-.8-1-.7-2.4.2-3.3 5.2-4.9 13.4-4.9 18.6 0 .9.9 1 2.3.2 3.300l-1 1.200c-.5.6-1.3.8-2 .5l-2.3-.9c-.7-.3-1.1-.9-1.1-1.600v-1.500a11 11 0 0 0-6.2 0v1.500c0 .7-.4 1.3-1.1 1.600l-2.3.9c-.7.3-1.5.1-2-.5z" />);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6 6 18" />);
export const CheckIcon = icon(<path d="m5 12.5 4.5 4.500L19 7.5" />);
export const LeftIcon = icon(<path d="m14.5 6-6 6 6 6" />);
export const RightIcon = icon(<path d="m9.5 6 6 6-6 6" />);
export const ResizeIcon = icon(<path d="M20 12v8h-8M20 20l-7-7M4 12V4h8M4 4l7 7" />);
export const PhoneSizeIcon = icon(<><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>);
export const DesktopSizeIcon = icon(<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></>);
export const PlayIcon = icon(<path d="M8 5.5v13l10.500-6.500z" />);
export const StopIcon = icon(<rect x="7" y="7" width="10" height="10" rx="2" />);
