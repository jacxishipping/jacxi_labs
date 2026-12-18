import { create } from "zustand";

export type JXIAState =
  | "IDLE"
  | "GREETING"
  | "CURIOUS"
  | "THINKING"
  | "LISTENING"
  | "EXPLAINING"
  | "POINTING"
  | "HAPPY"
  | "SLEEPING";

export type JXIAExpression =
  | "Neutral"
  | "Happy"
  | "Curious"
  | "Surprised"
  | "Thinking"
  | "Excited"
  | "Sad"
  | "Sleepy"
  | "Listening";

export type JXIAClip =
  | "idle_loop"
  | "greeting_wave"
  | "happy_bounce"
  | "curious_tilt"
  | "thinking_pose"
  | "listening_pose"
  | "explaining_gesture"
  | "point_left"
  | "point_right"
  | "success_dance"
  | "sleep_loop";

export type PointDirection = "left" | "right";

export interface StateMeta {
  clip: JXIAClip;
  expression: JXIAExpression;
  priority: number;
  message: string;
  durationMs?: number;
}

export const JXIA_STATE_META: Record<JXIAState, StateMeta> = {
  IDLE: {
    clip: "idle_loop",
    expression: "Neutral",
    priority: 1,
    message: "Standing by. Explore JacxiLabs or tap me anytime.",
  },
  GREETING: {
    clip: "greeting_wave",
    expression: "Happy",
    priority: 5,
    message: "Hello! I'm JXIA, the JacxiLabs studio mascot.",
    durationMs: 2600,
  },
  CURIOUS: {
    clip: "curious_tilt",
    expression: "Curious",
    priority: 3,
    message: "Interesting choice. Want to inspect how this works?",
  },
  THINKING: {
    clip: "thinking_pose",
    expression: "Thinking",
    priority: 4,
    message: "Evaluating architecture and state transitions...",
  },
  LISTENING: {
    clip: "listening_pose",
    expression: "Listening",
    priority: 4,
    message: "Listening closely. Pick a quick cue in my panel.",
  },
  EXPLAINING: {
    clip: "explaining_gesture",
    expression: "Curious",
    priority: 3,
    message: "Single shared WebGL context—zero duplicate canvases.",
  },
  POINTING: {
    clip: "point_right",
    expression: "Curious",
    priority: 3,
    message: "Look over here—this section drives live gestures.",
  },
  HAPPY: {
    clip: "happy_bounce",
    expression: "Happy",
    priority: 5,
    message: "Glad you're here! Clean ceramic geometry, restrained glow.",
    durationMs: 2200,
  },
  SLEEPING: {
    clip: "sleep_loop",
    expression: "Sleepy",
    priority: 2,
    message: "Resting quietly. Move or click to wake me up.",
  },
};

interface JXIASlice {
  state: JXIAState;
  clip: JXIAClip;
  expression: JXIAExpression;
  pointDirection: PointDirection;
  lastTransitionAt: number;
  pointer: { x: number; y: number };
  scrolledPastHero: boolean;
  companionOpen: boolean;
  companionDismissed: boolean;
  greetingVisible: boolean;
  greetingMessage: string;
  reducedMotion: boolean;
  glbAvailable: boolean;
  activeSection: string;

  // Actions
  transition: (
    nextState: JXIAState,
    options?: {
      force?: boolean;
      expression?: JXIAExpression;
      clip?: JXIAClip;
      pointDirection?: PointDirection;
      message?: string;
    }
  ) => void;
  setPointer: (x: number, y: number) => void;
  setScrolledPastHero: (value: boolean) => void;
  setCompanionOpen: (value: boolean) => void;
  toggleCompanionOpen: () => void;
  dismissCompanion: () => void;
  restoreCompanion: () => void;
  setGreetingVisible: (value: boolean) => void;
  setReducedMotion: (value: boolean) => void;
  setGlbAvailable: (value: boolean) => void;
  setActiveSection: (id: string) => void;
  triggerPoint: (dir: PointDirection, message?: string) => void;
  celebrate: () => void;
}

let returnToIdleTimer: ReturnType<typeof setTimeout> | null = null;

function clearTransientTimer() {
  if (returnToIdleTimer) {
    clearTimeout(returnToIdleTimer);
    returnToIdleTimer = null;
  }
}

export const useJXIAStore = create<JXIASlice>((set, get) => ({
  state: "IDLE",
  clip: "idle_loop",
  expression: "Neutral",
  pointDirection: "right",
  lastTransitionAt: Date.now(),
  pointer: { x: 0, y: 0 },
  scrolledPastHero: false,
  companionOpen: false,
  companionDismissed: false,
  greetingVisible: true,
  greetingMessage: JXIA_STATE_META.GREETING.message,
  reducedMotion: false,
  glbAvailable: false,
  activeSection: "hero",

  transition: (nextState, options = {}) => {
    const current = get();
    const currentMeta = JXIA_STATE_META[current.state];
    const nextMeta = JXIA_STATE_META[nextState];
    const now = Date.now();
    const elapsed = now - current.lastTransitionAt;

    // Controlled interruption: protect high-priority GREETING/HAPPY for 1s unless forced
    if (!options.force) {
      const protectedState =
        current.state === "GREETING" || current.state === "HAPPY";
      if (protectedState && elapsed < 1000 && nextMeta.priority < currentMeta.priority) {
        return;
      }
      if (nextState !== "IDLE" && current.state !== "SLEEPING" && nextMeta.priority < currentMeta.priority && elapsed < 650) {
        return;
      }
    }

    clearTransientTimer();

    const pointDirection = options.pointDirection ?? current.pointDirection;
    const clip =
      options.clip ??
      (nextState === "POINTING"
        ? pointDirection === "left"
          ? "point_left"
          : "point_right"
        : nextMeta.clip);

    set({
      state: nextState,
      clip,
      expression: options.expression ?? nextMeta.expression,
      pointDirection,
      lastTransitionAt: now,
      greetingMessage: options.message ?? nextMeta.message,
    });

    if (nextMeta.durationMs && nextState !== "IDLE") {
      returnToIdleTimer = setTimeout(() => {
        set({
          state: "IDLE",
          clip: "idle_loop",
          expression: "Neutral",
          lastTransitionAt: Date.now(),
        });
      }, nextMeta.durationMs);
    }
  },

  setPointer: (x, y) => set({ pointer: { x, y } }),
  setScrolledPastHero: (value) => set({ scrolledPastHero: value }),
  setCompanionOpen: (value) => set({ companionOpen: value }),
  toggleCompanionOpen: () => set((s) => ({ companionOpen: !s.companionOpen })),
  dismissCompanion: () => set({ companionDismissed: true, companionOpen: false }),
  restoreCompanion: () => set({ companionDismissed: false, greetingVisible: true }),
  setGreetingVisible: (value) => set({ greetingVisible: value }),
  setReducedMotion: (value) => set({ reducedMotion: value }),
  setGlbAvailable: (value) => set({ glbAvailable: value }),
  setActiveSection: (id) => set({ activeSection: id }),

  triggerPoint: (dir, message) => {
    get().transition("POINTING", {
      force: true,
      pointDirection: dir,
      clip: dir === "left" ? "point_left" : "point_right",
      expression: "Curious",
      message:
        message ??
        (dir === "left"
          ? "Highlighting architecture notes on the left."
          : "Checking out interactive controls on the right."),
    });
  },

  celebrate: () => {
    get().transition("HAPPY", {
      force: true,
      clip: "success_dance",
      expression: "Excited",
      message: "Milestone reached! Smooth crossfade engaged.",
    });
  },
}));
