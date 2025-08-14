export declare const TimeService: {
  initializeTimer: (durationInMinutes: number) => void;
  start: () => void;
  pause: () => void;
  reset: (options?: { time?: number; expire?: boolean; keepActive?: boolean }) => void;
  expire: () => void;
  subscribe: (callback: (state: any) => void) => () => void;
  notifyCallbacks: (extra?: any) => void;
  clearInterval: () => void;
  getState: () => {
    remainingTime: number;
    isActive: boolean;
    isExpired: boolean;
    duration: number;
    startTime: number | null;
  };
  formatTime: (seconds?: number) => string;
  saveToStorage: () => void;
  loadFromStorage: () => void;
  clearTimer: () => void;
};