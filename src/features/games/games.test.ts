import { describe, expect, it, beforeEach, vi } from "vitest";
import { GRAMMAR, MEMORY_PAIRS, PASSAGES, PHONICS, SENTENCES, SIGHT_WORDS, SPELLING, VOCABULARY, type Level } from "./content";
import {
  GAMES, ROUND_SIZE, answerOf, choiceRound, correctAnswer, loadBest, makeSum, memoryDeck, numberOptions,
  saveBest, scramble, starsFor, tileRound, type ChoiceGameId, type Rng,
} from "./engine";

const LEVELS: Level[] = ["easy", "hard"];
const CHOICE = GAMES.filter((g) => g.engine === "choice").map((g) => g.id as ChoiceGameId);

/** Small repeatable random source (mulberry32). */
function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const unique = (items: string[]) => new Set(items.map((s) => s.toLowerCase())).size === items.length;

describe("content", () => {
  it("has ten games", () => expect(GAMES).toHaveLength(10));

  it.each(LEVELS)("has enough well-formed %s content", (level) => {
    for (const [gap, , ...options] of PHONICS[level]) {
      expect(gap.match(/_+/g), gap).toHaveLength(1);
      expect(unique(options), gap).toBe(true);
      // Single-letter gaps are one underscore, two-letter sounds two.
      expect(gap.match(/_+/)![0].length, gap).toBe(options[0].length);
    }
    for (const words of SIGHT_WORDS[level]) expect(unique([...words]), words[0]).toBe(true);
    for (const [word, picture, clue] of SPELLING[level]) {
      expect(word).toMatch(/^[a-z]{3,}$/);
      expect(picture && clue).toBeTruthy();
    }
    for (const [word, ...options] of [...VOCABULARY[level], ...GRAMMAR[level]]) expect(unique(options), word).toBe(true);
    for (const [sentence] of GRAMMAR[level]) expect(sentence).toContain("___");
    for (const sentence of SENTENCES[level]) expect(sentence).toMatch(/^[A-Z].*[.?!]$/);
    for (const passage of PASSAGES[level])
      for (const [question, ...options] of passage.questions) expect(unique(options), question).toBe(true);
    for (const bank of [PHONICS, SIGHT_WORDS, SPELLING, VOCABULARY, GRAMMAR, SENTENCES])
      expect(bank[level].length).toBeGreaterThanOrEqual(16);
    expect(PASSAGES[level].length).toBeGreaterThanOrEqual(10);
    expect(unique(MEMORY_PAIRS[level].map(([a]) => a))).toBe(true);
    expect(unique(MEMORY_PAIRS[level].map(([, b]) => b))).toBe(true);
  });
});

describe("rounds", () => {
  it.each(CHOICE)("%s questions always contain exactly one correct answer", (game) => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 40; seed++) {
        const round = choiceRound(game, level, seeded(seed));
        expect(round.length).toBe(game === "reading" ? 6 : ROUND_SIZE);
        for (const q of round) {
          expect(unique(q.options)).toBe(true);
          expect(q.options.filter((o) => o === correctAnswer(game, level, q))).toHaveLength(1);
        }
      }
      expect(choiceRound(game, level, seeded(1))).not.toEqual(choiceRound(game, level, seeded(2)));
    }
  });

  it("tile puzzles never start solved", () => {
    for (const game of ["spelling", "sentences"] as const)
      for (const level of LEVELS)
        for (let seed = 1; seed <= 100; seed++) {
          const rng = seeded(seed);
          for (const puzzle of tileRound(game, level, rng)) {
            const order = scramble(puzzle, rng);
            expect([...order].sort((a, b) => a - b)).toEqual(puzzle.tiles.map((_, i) => i));
            expect(answerOf(puzzle, order)).not.toBe(puzzle.tiles.join(puzzle.joiner));
          }
        }
    // A shuffle that leaves everything in place is still mixed up.
    const puzzle = { prompt: "", tiles: ["c", "a", "t"], joiner: "" as const };
    expect(answerOf(puzzle, scramble(puzzle, () => 0.999999))).not.toBe("cat");
  });

  it("memory decks hold two of every pair", () => {
    for (const level of LEVELS) {
      const deck = memoryDeck(level, seeded(3));
      expect(deck).toHaveLength(level === "easy" ? 8 : 12);
      for (const card of deck) expect(deck.filter((c) => c.pair === card.pair)).toHaveLength(2);
    }
  });

  it("sums are right and stay in range", () => {
    const rng = seeded(7);
    for (let i = 0; i < 2000; i++) {
      for (const kind of ["addsub", "muldiv"] as const) {
        for (const level of LEVELS) {
          const { a, b, op, answer } = makeSum(kind, level, rng);
          expect(answer).toBe(op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b);
          expect(Number.isInteger(answer) && answer >= 0).toBe(true);
          if (kind === "addsub" && level === "easy") expect(Math.max(a, answer)).toBeLessThanOrEqual(20);
        }
      }
    }
    for (const n of [0, 1, 50]) {
      const options = numberOptions(n, rng);
      expect(options[0]).toBe(String(n));
      expect(unique(options) && options.length === 4 && options.every((o) => Number(o) >= 0)).toBe(true);
    }
  });
});

describe("best scores", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the highest score per child", () => {
    saveBest("a", "phonics", "easy", 80);
    saveBest("a", "phonics", "easy", 40);
    expect(loadBest("a")).toEqual({ "phonics.easy": 80 });
    expect(loadBest("b")).toEqual({});
  });

  it("survives broken or blocked storage", () => {
    localStorage.setItem("ace.games.best.v1:a", "not json");
    expect(loadBest("a")).toEqual({});
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(saveBest("a", "memory", "hard", 70)).toEqual({ "memory.hard": 70 });
    spy.mockRestore();
  });

  it("awards stars", () => expect([0, 30, 60, 100].map(starsFor)).toEqual([0, 1, 2, 3]));
});
