import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  name: string;
  profilePicture?: string | null;
  academicHealthScore: number;
}

interface ActiveTimer {
  subjectId: string;
  startTime: string | null;
  duration: number; // in minutes
  isRunning: boolean;
  interruptions: number;
  elapsedSeconds: number;
}

interface StoreState {
  token: string | null;
  user: User | null;
  activeTimer: ActiveTimer;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  startTimer: (subjectId: string, duration: number) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  tickTimer: () => void;
  incrementInterruptions: () => void;
  resetTimer: () => void;
  logout: () => void;
}

const initialTimerState: ActiveTimer = {
  subjectId: '',
  startTime: null,
  duration: 180,
  isRunning: false,
  interruptions: 0,
  elapsedSeconds: 0,
};

export const useStore = create<StoreState>((set) => ({
  token: localStorage.getItem('studyrhythm_token'),
  user: null,
  activeTimer: (() => {
    try {
      const saved = localStorage.getItem('studyrhythm_timer');
      return saved ? JSON.parse(saved) : initialTimerState;
    } catch {
      return initialTimerState;
    }
  })(),

  setToken: (token) => {
    if (token) {
      localStorage.setItem('studyrhythm_token', token);
    } else {
      localStorage.removeItem('studyrhythm_token');
    }
    set({ token });
  },

  setUser: (user) => set({ user }),

  startTimer: (subjectId, duration) => set((state) => {
    const timer = {
      subjectId,
      duration,
      startTime: new Date().toISOString(),
      isRunning: true,
      interruptions: 0,
      elapsedSeconds: 0,
    };
    localStorage.setItem('studyrhythm_timer', JSON.stringify(timer));
    return { activeTimer: timer };
  }),

  pauseTimer: () => set((state) => {
    const timer = { ...state.activeTimer, isRunning: false };
    localStorage.setItem('studyrhythm_timer', JSON.stringify(timer));
    return { activeTimer: timer };
  }),

  resumeTimer: () => set((state) => {
    const timer = { ...state.activeTimer, isRunning: true };
    localStorage.setItem('studyrhythm_timer', JSON.stringify(timer));
    return { activeTimer: timer };
  }),

  tickTimer: () => set((state) => {
    const nextSeconds = state.activeTimer.elapsedSeconds + 1;
    const timer = { ...state.activeTimer, elapsedSeconds: nextSeconds };
    
    // Save state to survive page reloads
    localStorage.setItem('studyrhythm_timer', JSON.stringify(timer));
    return { activeTimer: timer };
  }),

  incrementInterruptions: () => set((state) => {
    const timer = { ...state.activeTimer, interruptions: state.activeTimer.interruptions + 1 };
    localStorage.setItem('studyrhythm_timer', JSON.stringify(timer));
    return { activeTimer: timer };
  }),

  resetTimer: () => set(() => {
    localStorage.removeItem('studyrhythm_timer');
    return { activeTimer: initialTimerState };
  }),

  logout: () => set(() => {
    localStorage.removeItem('studyrhythm_token');
    localStorage.removeItem('studyrhythm_timer');
    return { token: null, user: null, activeTimer: initialTimerState };
  }),
}));
