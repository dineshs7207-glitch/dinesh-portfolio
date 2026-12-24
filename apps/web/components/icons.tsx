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
export const VoiceOnIcon = icon(<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />);
export const VoiceOffIcon = icon(<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5" />);
