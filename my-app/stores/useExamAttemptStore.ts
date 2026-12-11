import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OptionKey, SubtestCode } from "@/lib/types";

export interface LocalAttemptDraft {
  attemptId: string;
  packageId: string;
  answers: Record<string, OptionKey>;
  flaggedQuestions: string[];
  currentSubtest: SubtestCode;
  currentIndex: number;
  subtestRemainingSeconds: Record<string, number>;
  lastSyncedAt: string | null;
}

interface ExamAttemptStoreState {
  drafts: Record<string, LocalAttemptDraft>;
  initDraft: (draft: LocalAttemptDraft) => void;
  setAnswer: (attemptId: string, questionId: string, option: OptionKey) => void;
  clearAnswer: (attemptId: string, questionId: string) => void;
  toggleFlag: (attemptId: string, questionId: string) => void;
  setNavigation: (
    attemptId: string,
    subtest: SubtestCode,
    index: number
  ) => void;
  tickSubtestTimer: (attemptId: string, subtest: SubtestCode) => void;
  setSubtestRemaining: (
    attemptId: string,
    subtest: SubtestCode,
    seconds: number
  ) => void;
  markSynced: (attemptId: string) => void;
  removeDraft: (attemptId: string) => void;
}

export const useExamAttemptStore = create<ExamAttemptStoreState>()(
  persist(
    (set) => ({
      drafts: {},

      initDraft: (draft) =>
        set((state) => {
          const existing = state.drafts[draft.attemptId];
          if (existing) {
            return state;
          }
          return {
            drafts: {
              ...state.drafts,
              [draft.attemptId]: draft,
            },
          };
        }),

      setAnswer: (attemptId, questionId, option) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                answers: {
                  ...current.answers,
                  [questionId]: option,
                },
              },
            },
          };
        }),

      clearAnswer: (attemptId, questionId) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          const nextAnswers = { ...current.answers };
          delete nextAnswers[questionId];
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                answers: nextAnswers,
              },
            },
          };
        }),

      toggleFlag: (attemptId, questionId) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          const exists = current.flaggedQuestions.includes(questionId);
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                flaggedQuestions: exists
                  ? current.flaggedQuestions.filter((id) => id !== questionId)
                  : [...current.flaggedQuestions, questionId],
              },
            },
          };
        }),

      setNavigation: (attemptId, subtest, index) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                currentSubtest: subtest,
                currentIndex: index,
              },
            },
          };
        }),

      tickSubtestTimer: (attemptId, subtest) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          const prev = current.subtestRemainingSeconds[subtest] ?? 0;
          if (prev <= 0) return state;
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                subtestRemainingSeconds: {
                  ...current.subtestRemainingSeconds,
                  [subtest]: prev - 1,
                },
              },
            },
          };
        }),

      setSubtestRemaining: (attemptId, subtest, seconds) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                subtestRemainingSeconds: {
                  ...current.subtestRemainingSeconds,
                  [subtest]: Math.max(0, seconds),
                },
              },
            },
          };
        }),

      markSynced: (attemptId) =>
        set((state) => {
          const current = state.drafts[attemptId];
          if (!current) return state;
          return {
            drafts: {
              ...state.drafts,
              [attemptId]: {
                ...current,
                lastSyncedAt: new Date().toISOString(),
              },
            },
          };
        }),

      removeDraft: (attemptId) =>
        set((state) => {
          const next = { ...state.drafts };
          delete next[attemptId];
          return { drafts: next };
        }),
    }),
    {
      name: "berani-ptn-exam-drafts-v1",
    }
  )
);
