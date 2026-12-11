import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LockInLocalStatus =
  | "idle"
  | "running"
  | "paused_afk"
  | "completed"
  | "aborted";

interface LockInState {
  sessionId: string | null;
  subject: string;
  status: LockInLocalStatus;
  startedAtMs: number | null;
  accumulatedMs: number;
  lastResumeAtMs: number | null;
  hiddenSinceMs: number | null;
  lastAfkPromptAtMs: number | null;
  afkChecksPassed: number;
  tabSwitches: number;
  abortReason: string | null;

  startSession: (sessionId: string, subject: string) => void;
  markHidden: (timestampMs: number) => void;
  clearHidden: () => void;
  incrementTabSwitch: () => void;
  triggerAfkPause: () => void;
  confirmAfkCheck: () => void;
  completeSession: () => void;
  abortSession: (reason: string) => void;
  resetSession: () => void;
}

export const useLockInStore = create<LockInState>()(
  persist(
    (set, get) => ({
      sessionId: null,
      subject: "PU",
      status: "idle",
      startedAtMs: null,
      accumulatedMs: 0,
      lastResumeAtMs: null,
      hiddenSinceMs: null,
      lastAfkPromptAtMs: null,
      afkChecksPassed: 0,
      tabSwitches: 0,
      abortReason: null,

      startSession: (sessionId, subject) => {
        const now = Date.now();
        set({
          sessionId,
          subject,
          status: "running",
          startedAtMs: now,
          accumulatedMs: 0,
          lastResumeAtMs: now,
          hiddenSinceMs: null,
          lastAfkPromptAtMs: now,
          afkChecksPassed: 0,
          tabSwitches: 0,
          abortReason: null,
        });
      },

      markHidden: (timestampMs) => {
        if (get().hiddenSinceMs === null) {
          set({ hiddenSinceMs: timestampMs });
        }
      },

      clearHidden: () => set({ hiddenSinceMs: null }),

      incrementTabSwitch: () =>
        set((state) => ({ tabSwitches: state.tabSwitches + 1 })),

      triggerAfkPause: () => {
        const state = get();
        if (state.status !== "running") return;
        const now = Date.now();
        const segment = state.lastResumeAtMs ? now - state.lastResumeAtMs : 0;
        set({
          status: "paused_afk",
          accumulatedMs: state.accumulatedMs + Math.max(0, segment),
          lastResumeAtMs: null,
        });
      },

      confirmAfkCheck: () => {
        const now = Date.now();
        set((state) => ({
          status: "running",
          lastResumeAtMs: now,
          lastAfkPromptAtMs: now,
          afkChecksPassed: state.afkChecksPassed + 1,
        }));
      },

      completeSession: () => {
        const state = get();
        const now = Date.now();
        const segment =
          state.status === "running" && state.lastResumeAtMs
            ? now - state.lastResumeAtMs
            : 0;
        set({
          status: "completed",
          accumulatedMs: state.accumulatedMs + Math.max(0, segment),
          lastResumeAtMs: null,
          hiddenSinceMs: null,
        });
      },

      abortSession: (reason) => {
        const state = get();
        const now = Date.now();
        const segment =
          state.status === "running" && state.lastResumeAtMs
            ? now - state.lastResumeAtMs
            : 0;
        set({
          status: "aborted",
          accumulatedMs: state.accumulatedMs + Math.max(0, segment),
          lastResumeAtMs: null,
          hiddenSinceMs: null,
          abortReason: reason,
        });
      },

      resetSession: () =>
        set({
          sessionId: null,
          status: "idle",
          startedAtMs: null,
          accumulatedMs: 0,
          lastResumeAtMs: null,
          hiddenSinceMs: null,
          lastAfkPromptAtMs: null,
          afkChecksPassed: 0,
          tabSwitches: 0,
          abortReason: null,
        }),
    }),
    {
      name: "berani-ptn-lockin-v1",
    }
  )
);
