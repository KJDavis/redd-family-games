import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../../../stores/gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  describe('initial state', () => {
    it('starts with score 0', () => {
      expect(useGameStore.getState().score).toBe(0);
    });

    it('starts with empty answered questions', () => {
      expect(useGameStore.getState().answeredQuestions).toEqual([]);
    });

    it('starts with empty collected memories', () => {
      expect(useGameStore.getState().collectedMemories).toEqual([]);
    });

    it('starts with empty discovered zones', () => {
      expect(useGameStore.getState().discoveredZones).toEqual([]);
    });

    it('starts with empty NPC interactions', () => {
      expect(useGameStore.getState().npcInteractions).toEqual({});
    });

    it('starts with avatarId null', () => {
      expect(useGameStore.getState().avatarId).toBeNull();
    });

    it('starts with audioMuted false', () => {
      expect(useGameStore.getState().audioMuted).toBe(false);
    });

    it('starts with hintShownFor as empty record', () => {
      expect(useGameStore.getState().hintShownFor).toEqual({});
    });
  });

  describe('addScore', () => {
    it('increments score by the given points', () => {
      useGameStore.getState().addScore(10);
      expect(useGameStore.getState().score).toBe(10);
    });

    it('accumulates across multiple calls', () => {
      useGameStore.getState().addScore(10);
      useGameStore.getState().addScore(15);
      expect(useGameStore.getState().score).toBe(25);
    });
  });

  describe('markQuestionAnswered', () => {
    it('adds a question ID to the list', () => {
      useGameStore.getState().markQuestionAnswered('q1');
      expect(useGameStore.getState().answeredQuestions).toEqual(['q1']);
    });

    it('does not add duplicate IDs', () => {
      useGameStore.getState().markQuestionAnswered('q1');
      useGameStore.getState().markQuestionAnswered('q1');
      expect(useGameStore.getState().answeredQuestions).toEqual(['q1']);
    });

    it('preserves insertion order', () => {
      useGameStore.getState().markQuestionAnswered('q2');
      useGameStore.getState().markQuestionAnswered('q1');
      expect(useGameStore.getState().answeredQuestions).toEqual(['q2', 'q1']);
    });
  });

  describe('collectMemory', () => {
    it('adds a memory ID', () => {
      useGameStore.getState().collectMemory('m1');
      expect(useGameStore.getState().collectedMemories).toEqual(['m1']);
    });

    it('does not add duplicates', () => {
      useGameStore.getState().collectMemory('m1');
      useGameStore.getState().collectMemory('m1');
      expect(useGameStore.getState().collectedMemories).toEqual(['m1']);
    });
  });

  describe('discoverZone', () => {
    it('adds a zone ID', () => {
      useGameStore.getState().discoverZone('heritage-grove');
      expect(useGameStore.getState().discoveredZones).toEqual([
        'heritage-grove',
      ]);
    });

    it('does not add duplicates', () => {
      useGameStore.getState().discoverZone('heritage-grove');
      useGameStore.getState().discoverZone('heritage-grove');
      expect(useGameStore.getState().discoveredZones).toEqual([
        'heritage-grove',
      ]);
    });

    it('tracks multiple zones', () => {
      useGameStore.getState().discoverZone('heritage-grove');
      useGameStore.getState().discoverZone('faith-chapel');
      expect(useGameStore.getState().discoveredZones).toEqual([
        'heritage-grove',
        'faith-chapel',
      ]);
    });
  });

  describe('recordNPCInteraction', () => {
    it('records first interaction with count 1', () => {
      useGameStore.getState().recordNPCInteraction('npc-1');
      expect(useGameStore.getState().npcInteractions).toEqual({ 'npc-1': 1 });
    });

    it('increments on subsequent interactions', () => {
      useGameStore.getState().recordNPCInteraction('npc-1');
      useGameStore.getState().recordNPCInteraction('npc-1');
      expect(useGameStore.getState().npcInteractions['npc-1']).toBe(2);
    });

    it('tracks multiple NPCs independently', () => {
      useGameStore.getState().recordNPCInteraction('npc-1');
      useGameStore.getState().recordNPCInteraction('npc-2');
      expect(useGameStore.getState().npcInteractions).toEqual({
        'npc-1': 1,
        'npc-2': 1,
      });
    });
  });

  describe('setAvatar', () => {
    it('sets avatarId in store', () => {
      useGameStore.getState().setAvatar('avatar-3');
      expect(useGameStore.getState().avatarId).toBe('avatar-3');
    });

    it('overwrites a previously selected avatar', () => {
      useGameStore.getState().setAvatar('avatar-1');
      useGameStore.getState().setAvatar('avatar-5');
      expect(useGameStore.getState().avatarId).toBe('avatar-5');
    });

    it('is immutable — does not mutate existing state', () => {
      const before = useGameStore.getState();
      useGameStore.getState().setAvatar('avatar-2');
      const after = useGameStore.getState();
      // State object reference changes on update
      expect(before).not.toBe(after);
    });
  });

  describe('setAudioMuted', () => {
    it('sets audioMuted to true', () => {
      useGameStore.getState().setAudioMuted(true);
      expect(useGameStore.getState().audioMuted).toBe(true);
    });

    it('sets audioMuted to false', () => {
      useGameStore.getState().setAudioMuted(true);
      useGameStore.getState().setAudioMuted(false);
      expect(useGameStore.getState().audioMuted).toBe(false);
    });
  });

  describe('recordPuzzleWrongAttempt', () => {
    it('initialises a count of 1 on first wrong attempt', () => {
      useGameStore.getState().recordPuzzleWrongAttempt('patience-q1');
      expect(useGameStore.getState().hintShownFor['patience-q1']).toBe(1);
    });

    it('increments count on subsequent wrong attempts', () => {
      useGameStore.getState().recordPuzzleWrongAttempt('kj-q3');
      useGameStore.getState().recordPuzzleWrongAttempt('kj-q3');
      expect(useGameStore.getState().hintShownFor['kj-q3']).toBe(2);
    });

    it('tracks different puzzles independently', () => {
      useGameStore.getState().recordPuzzleWrongAttempt('patience-q1');
      useGameStore.getState().recordPuzzleWrongAttempt('roberta-q1');
      useGameStore.getState().recordPuzzleWrongAttempt('patience-q1');
      expect(useGameStore.getState().hintShownFor).toEqual({
        'patience-q1': 2,
        'roberta-q1': 1,
      });
    });

    it('produces new object reference on each call (immutable)', () => {
      useGameStore.getState().recordPuzzleWrongAttempt('kj-q4');
      const first = useGameStore.getState().hintShownFor;
      useGameStore.getState().recordPuzzleWrongAttempt('kj-q4');
      const second = useGameStore.getState().hintShownFor;
      expect(first).not.toBe(second);
    });
  });

  describe('resetGame', () => {
    it('resets all state to initial values', () => {
      useGameStore.getState().addScore(50);
      useGameStore.getState().markQuestionAnswered('q1');
      useGameStore.getState().collectMemory('m1');
      useGameStore.getState().discoverZone('heritage-grove');
      useGameStore.getState().recordNPCInteraction('npc-1');

      useGameStore.getState().resetGame();

      const state = useGameStore.getState();
      expect(state.score).toBe(0);
      expect(state.answeredQuestions).toEqual([]);
      expect(state.collectedMemories).toEqual([]);
      expect(state.discoveredZones).toEqual([]);
      expect(state.npcInteractions).toEqual({});
    });

    it('resets avatarId to null', () => {
      useGameStore.getState().setAvatar('avatar-4');
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().avatarId).toBeNull();
    });

    it('resets audioMuted to false', () => {
      useGameStore.getState().setAudioMuted(true);
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().audioMuted).toBe(false);
    });

    it('resets hintShownFor to empty record', () => {
      useGameStore.getState().recordPuzzleWrongAttempt('patience-q3');
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().hintShownFor).toEqual({});
    });
  });

  describe('immutability', () => {
    it('returns new array references on markQuestionAnswered', () => {
      useGameStore.getState().markQuestionAnswered('q1');
      const first = useGameStore.getState().answeredQuestions;
      useGameStore.getState().markQuestionAnswered('q2');
      const second = useGameStore.getState().answeredQuestions;
      expect(first).not.toBe(second);
    });

    it('returns new array references on collectMemory', () => {
      useGameStore.getState().collectMemory('m1');
      const first = useGameStore.getState().collectedMemories;
      useGameStore.getState().collectMemory('m2');
      const second = useGameStore.getState().collectedMemories;
      expect(first).not.toBe(second);
    });

    it('returns new object references on recordNPCInteraction', () => {
      useGameStore.getState().recordNPCInteraction('npc-1');
      const first = useGameStore.getState().npcInteractions;
      useGameStore.getState().recordNPCInteraction('npc-2');
      const second = useGameStore.getState().npcInteractions;
      expect(first).not.toBe(second);
    });

    it('returns new array references on discoverZone', () => {
      useGameStore.getState().discoverZone('heritage-grove');
      const first = useGameStore.getState().discoveredZones;
      useGameStore.getState().discoverZone('faith-chapel');
      const second = useGameStore.getState().discoveredZones;
      expect(first).not.toBe(second);
    });
  });
});
