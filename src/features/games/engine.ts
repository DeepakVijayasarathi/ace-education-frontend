/** Game rules shared by the three engines: round building, scoring and best scores. */
import {
  GRAMMAR, MEMORY_PAIRS, PASSAGES, PHONICS, SENTENCES, SIGHT_WORDS, SPELLING, VOCABULARY,
  type Level, type Question, type TilePuzzle,
} from "./content";

export type { Level, Question, TilePuzzle };
export type Rng = () => number;

export const LEVELS: { id: Level; label: string; ages: string }[] = [
  { id: "easy", label: "Easy", ages: "Ages 4–7" },
  { id: "hard", label: "Challenge", ages: "Ages 8–12" },
];

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const sample = <T,>(items: readonly T[], count: number, rng: Rng) => shuffle(items, rng).slice(0, count);
const int = (min: number, max: number, rng: Rng) => min + Math.floor(rng() * (max - min + 1));

/* ---------- Maths ---------- */

export interface Sum {
  a: number;
  b: number;
  op: "+" | "−" | "×" | "÷";
  answer: number;
}

export function makeSum(kind: "addsub" | "muldiv", level: Level, rng: Rng = Math.random): Sum {
  const easy = level === "easy";
  const first = rng() < 0.5;
  if (kind === "addsub") {
    if (first) {
      const a = int(1, easy ? 10 : 499, rng);
      const b = int(1, easy ? 10 : 499, rng);
      return { a, b, op: "+", answer: a + b };
    }
    const a = int(2, easy ? 20 : 999, rng);
    const b = int(1, a, rng);
    return { a, b, op: "−", answer: a - b };
  }
  const table = easy ? [2, 5, 10][int(0, 2, rng)] : int(3, 12, rng);
  const other = int(easy ? 1 : 2, easy ? 10 : 15, rng);
  if (first) return { a: other, b: table, op: "×", answer: other * table };
  return { a: other * table, b: table, op: "÷", answer: other };
}

/** The right answer first, then three different non-negative near misses. */
export function numberOptions(answer: number, rng: Rng = Math.random): string[] {
  const near = [1, -1, 2, -2, 3, -3, 10, -10].map((d) => answer + d).filter((n) => n >= 0);
  return [answer, ...sample(near, 3, rng)].map(String);
}

function mathsRound(kind: "addsub" | "muldiv", level: Level, count: number, rng: Rng): Question[] {
  const seen = new Map<string, Question>();
  while (seen.size < count) {
    const s = makeSum(kind, level, rng);
    const text = `${s.a} ${s.op} ${s.b}`;
    seen.set(text, { prompt: "What is the answer?", big: `${text} = ?`, options: numberOptions(s.answer, rng) });
  }
  return [...seen.values()];
}

/* ---------- Rounds ---------- */

export const ROUND_SIZE = 8;
const TILE_ROUND = 6;

export function choiceRound(game: ChoiceGameId, level: Level, rng: Rng = Math.random): Question[] {
  let round: Question[];
  switch (game) {
    case "phonics":
      round = sample(PHONICS[level], ROUND_SIZE, rng).map(([gap, picture, ...options]) => ({
        prompt: "Which sound is missing?",
        big: `${picture}  ${gap}`,
        say: gap.replace(/_+/, options[0]),
        options,
      }));
      break;
    case "sight":
      round = sample(SIGHT_WORDS[level], ROUND_SIZE, rng).map((words) => ({
        prompt: "Which word did you see?",
        flash: words[0],
        say: words[0],
        options: [...words],
      }));
      break;
    case "vocabulary":
      round = sample(VOCABULARY[level], ROUND_SIZE, rng).map(([word, ...options]) => ({
        prompt: level === "easy" ? "Tap the opposite of" : "Tap the word that means the same as",
        big: word,
        options,
      }));
      break;
    case "grammar":
      round = sample(GRAMMAR[level], ROUND_SIZE, rng).map(([sentence, ...options]) => ({
        prompt: "Fill in the gap",
        big: sentence,
        options,
      }));
      break;
    case "reading":
      // Three stories, both of their questions, kept together.
      round = sample(PASSAGES[level], 3, rng).flatMap((p) =>
        p.questions.map(([prompt, ...options]) => ({ prompt, options, passage: p.text, say: p.text }))
      );
      break;
    case "addsub":
    case "muldiv":
      round = mathsRound(game, level, ROUND_SIZE, rng);
      break;
  }
  return round.map((q) => ({ ...q, options: shuffle(q.options, rng) }));
}

/** The right option of a shuffled question, looked up again from the source content. */
export function correctAnswer(game: ChoiceGameId, level: Level, q: Question): string {
  switch (game) {
    case "phonics":
      return PHONICS[level].find(([gap, picture]) => q.big === `${picture}  ${gap}`)![2];
    case "sight":
      return q.flash!;
    case "vocabulary":
      return VOCABULARY[level].find(([word]) => word === q.big)![1];
    case "grammar":
      return GRAMMAR[level].find(([sentence]) => sentence === q.big)![1];
    case "reading":
      return PASSAGES[level].find((p) => p.text === q.passage)!.questions.find(([text]) => text === q.prompt)![1];
    case "addsub":
    case "muldiv": {
      const [a, op, b] = q.big!.split(" ");
      const x = Number(a);
      const y = Number(b);
      return String(op === "+" ? x + y : op === "−" ? x - y : op === "×" ? x * y : x / y);
    }
  }
}

export function answerOf(p: TilePuzzle, order: number[]): string {
  return order.map((i) => p.tiles[i]).join(p.joiner);
}

/** Tile indexes mixed up so the starting order never already reads as the answer. */
export function scramble(p: TilePuzzle, rng: Rng = Math.random): number[] {
  const solved = p.tiles.join(p.joiner);
  const order = shuffle(p.tiles.map((_, i) => i), rng);
  if (answerOf(p, order) !== solved) return order;
  // Unlucky shuffle: rotate until it differs (every puzzle has at least two different tiles).
  for (let n = 1; n < order.length; n++) {
    const rotated = [...order.slice(n), ...order.slice(0, n)];
    if (answerOf(p, rotated) !== solved) return rotated;
  }
  return order;
}

export function tileRound(game: TileGameId, level: Level, rng: Rng = Math.random): TilePuzzle[] {
  if (game === "spelling") {
    return sample(SPELLING[level], TILE_ROUND, rng).map(([word, picture, clue]) => ({
      prompt: clue,
      big: picture,
      tiles: word.split(""),
      joiner: "",
    }));
  }
  return sample(SENTENCES[level], TILE_ROUND, rng).map((sentence) => ({
    prompt: "Tap the words in order to make a sentence",
    tiles: sentence.split(" "),
    joiner: " ",
  }));
}

/* ---------- Memory ---------- */

export interface MemoryCard {
  face: string;
  pair: number;
}

export function memoryDeck(level: Level, rng: Rng = Math.random): MemoryCard[] {
  const pairs = sample(MEMORY_PAIRS[level], level === "easy" ? 4 : 6, rng);
  return shuffle(
    pairs.flatMap(([a, b], pair) => [{ face: a, pair }, { face: b, pair }]),
    rng
  );
}

/* ---------- Scoring ---------- */

export const percent = (right: number, total: number) => (total > 0 ? Math.round((right / total) * 100) : 0);
export const starsFor = (score: number) => (score >= 90 ? 3 : score >= 60 ? 2 : score > 0 ? 1 : 0);

/* ---------- Best scores, per child, on this device ---------- */

export type BestScores = Record<string, number>;

const storageKey = (childKey: string) => `ace.games.best.v1:${childKey}`;
export const scoreKey = (game: GameId, level: Level) => `${game}.${level}`;

export function loadBest(childKey: string): BestScores {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(childKey)) ?? "{}");
    if (!raw || typeof raw !== "object") return {};
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "number" && v >= 0 && v <= 100));
  } catch {
    return {};
  }
}

/** Keeps the higher score; returns the updated table even if storage is unavailable. */
export function saveBest(childKey: string, game: GameId, level: Level, score: number): BestScores {
  const best = loadBest(childKey);
  const key = scoreKey(game, level);
  best[key] = Math.max(score, best[key] ?? 0);
  try {
    localStorage.setItem(storageKey(childKey), JSON.stringify(best));
  } catch {
    // Private mode or full storage: the score just is not remembered.
  }
  return best;
}

/* ---------- Catalogue ---------- */

export type ChoiceGameId = "phonics" | "sight" | "vocabulary" | "grammar" | "reading" | "addsub" | "muldiv";
export type TileGameId = "spelling" | "sentences";
export type GameId = ChoiceGameId | TileGameId | "memory";

export type GameInfo = { title: string; icon: string; blurb: string } & (
  | { engine: "choice"; id: ChoiceGameId }
  | { engine: "tiles"; id: TileGameId }
  | { engine: "memory"; id: "memory" }
);

export const GAMES: GameInfo[] = [
  { id: "phonics", engine: "choice", title: "Phonics", icon: "🔤", blurb: "Find the missing sound" },
  { id: "sight", engine: "choice", title: "Sight Words", icon: "👀", blurb: "Look quickly, then pick" },
  { id: "spelling", engine: "tiles", title: "Spelling", icon: "🐝", blurb: "Build the word" },
  { id: "vocabulary", engine: "choice", title: "Vocabulary", icon: "💬", blurb: "Opposites and same meanings" },
  { id: "grammar", engine: "choice", title: "Grammar", icon: "✏️", blurb: "Fill in the gap" },
  { id: "sentences", engine: "tiles", title: "Sentence Builder", icon: "🧱", blurb: "Put the words in order" },
  { id: "reading", engine: "choice", title: "Reading", icon: "📖", blurb: "Read a story and answer" },
  { id: "addsub", engine: "choice", title: "Add & Subtract", icon: "➕", blurb: "Quick sums" },
  { id: "muldiv", engine: "choice", title: "Times & Divide", icon: "✖️", blurb: "Tables and sharing" },
  { id: "memory", engine: "memory", title: "Memory Match", icon: "🧠", blurb: "Find the pairs" },
];
