import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface GameState {
  score: number;
  answeredQuestions: readonly string[];
  collectedMemories: readonly string[];
  discoveredZones: readonly string[];
  npcInteractions: Readonly<Record<string, number>>;
  /** null = avatar pick screen required on next load */
  avatarId: string | null;
  /** default false; persists via localStorage */
  audioMuted: boolean;
  /** puzzleId -> number of wrong attempts (used to trigger hint shimmer) */
  hintShownFor: Readonly<Record<string, number>>;
}

interface GameActions {
  addScore: (points: number) => void;
  markQuestionAnswered: (questionId: string) => void;
  collectMemory: (memoryId: string) => void;
  discoverZone: (zoneId: string) => void;
  recordNPCInteraction: (npcId: string) => void;
  resetGame: () => void;
  /** WS-A: set the chosen avatar; persists so overlay is skipped on reload */
  setAvatar: (avatarId: string) => void;
  /** WS-D: toggle audio mute; persists */
  setAudioMuted: (muted: boolean) => void;
  /** WS-C: track wrong puzzle attempts (drives hint shimmer after 2 wrong) */
  recordPuzzleWrongAttempt: (puzzleId: string) => void;
}

type GameStore = GameState & GameActions;

const INITIAL_STATE: GameState = {
  score: 0,
  answeredQuestions: [],
  collectedMemories: [],
  discoveredZones: [],
  npcInteractions: {},
  avatarId: null,
  audioMuted: false,
  hintShownFor: {},
};

const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      ...INITIAL_STATE,

      addScore: (points) =>
        set((state) => ({
          score: state.score + points,
        })),

      markQuestionAnswered: (questionId) =>
        set((state) => {
          if (state.answeredQuestions.includes(questionId)) {
            return state;
          }
          return {
            answeredQuestions: [...state.answeredQuestions, questionId],
          };
        }),

      collectMemory: (memoryId) =>
        set((state) => {
          if (state.collectedMemories.includes(memoryId)) {
            return state;
          }
          return {
            collectedMemories: [...state.collectedMemories, memoryId],
          };
        }),

      discoverZone: (zoneId) =>
        set((state) => {
          if (state.discoveredZones.includes(zoneId)) {
            return state;
          }
          return {
            discoveredZones: [...state.discoveredZones, zoneId],
          };
        }),

      recordNPCInteraction: (npcId) =>
        set((state) => ({
          npcInteractions: {
            ...state.npcInteractions,
            [npcId]: (state.npcInteractions[npcId] ?? 0) + 1,
          },
        })),

      setAvatar: (avatarId) =>
        set({ avatarId }),

      setAudioMuted: (muted) =>
        set({ audioMuted: muted }),

      recordPuzzleWrongAttempt: (puzzleId) =>
        set((state) => ({
          hintShownFor: {
            ...state.hintShownFor,
            [puzzleId]: (state.hintShownFor[puzzleId] ?? 0) + 1,
          },
        })),

      resetGame: () => set(INITIAL_STATE),
    }),
    {
      name: 'reunion-quest-storage',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persistedState, _version) => {
        // v1 → v2: initialise new fields so existing localStorage doesn't crash
        const state = persistedState as Partial<GameState>;
        return {
          ...state,
          avatarId: state.avatarId ?? null,
          audioMuted: state.audioMuted ?? false,
          hintShownFor: state.hintShownFor ?? {},
        };
      },
      partialize: (state) => ({
        score: state.score,
        answeredQuestions: state.answeredQuestions,
        collectedMemories: state.collectedMemories,
        discoveredZones: state.discoveredZones,
        npcInteractions: state.npcInteractions,
        avatarId: state.avatarId,
        audioMuted: state.audioMuted,
        hintShownFor: state.hintShownFor,
      }),
    }
  )
);

export { useGameStore };
export type { GameState, GameActions, GameStore };
