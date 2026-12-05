export interface DialogLine {
  readonly speaker: string;
  readonly text: string;
  readonly triggersTrivia?: boolean;
}

export interface TriviaQuestion {
  readonly id: string;
  readonly question: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
  readonly points: number;
}

export interface GameNPC {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly spriteKey: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly zoneId: string;
  readonly dialog: readonly DialogLine[];
  /** @deprecated WS-C v2: MCQ banks replaced by mini-puzzle scenes. Remove in next major release. */
  readonly triviaQuestions: readonly TriviaQuestion[];
}

export interface Collectible {
  readonly id: string;
  readonly name: string;
  readonly story: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly zoneId: string;
  readonly familyMemberId?: string;
}

/**
 * WS-B/WS-C: v2 photo-frame collectible shape.
 * Replaces the old Collectible.story paragraph with a short caption.
 * Each id matches a puzzleId from the 6 keeper questions.
 */
export interface PhotoFrameCollectible {
  readonly id: string;
  readonly puzzleId: string;
  readonly title: string;
  readonly caption: string;
  readonly artKey: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly zoneId: string;
}

/** Props shared by every mini-puzzle scene component (WS-C). */
export interface PuzzleProps {
  readonly puzzleId: string;
  readonly onSolved: (puzzleId: string) => void;
  readonly onSkip: () => void;
}

export interface MapZone {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly bounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly npcIds: readonly string[];
  readonly memoryIds: readonly string[];
}

export type DialogState = 'idle' | 'dialog' | 'trivia' | 'result';

export interface DialogSnapshot {
  readonly state: DialogState;
  readonly npc: GameNPC | null;
  readonly currentLineIndex: number;
  readonly currentQuestion: TriviaQuestion | null;
  readonly lastAnswerCorrect: boolean | null;
  readonly lastExplanation: string | null;
  readonly lastPointsAwarded: number;
}
