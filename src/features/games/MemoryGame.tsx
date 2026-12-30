import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { memoryDeck, percent, type Level } from "./engine";

export function MemoryGame({ level, onDone }: { level: Level; onDone: (score: number) => void }) {
  const [deck] = useState(() => memoryDeck(level));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const pairs = deck.length / 2;

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open;
    const isPair = deck[a].pair === deck[b].pair;
    const timer = setTimeout(() => {
      if (isPair) setMatched((m) => [...m, deck[a].pair]);
      setOpen([]);
    }, isPair ? 400 : 1200);
    return () => clearTimeout(timer);
  }, [open, deck]);

  useEffect(() => {
    if (matched.length !== pairs) return;
    // Luck decides the first looks, so allow as many extra turns as there are pairs before losing marks.
    const timer = setTimeout(() => onDone(Math.min(100, percent(pairs * 2, moves))), 800);
    return () => clearTimeout(timer);
  }, [matched, pairs, moves, onDone]);

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i)) return;
    if (open.length === 1) setMoves((n) => n + 1);
    setOpen([...open, i]);
  };

  const looking = open.length === 2;
  const isPair = looking && deck[open[0]].pair === deck[open[1]].pair;

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <p className="game-prompt rounded-full px-5 py-2 text-base font-bold" role="status">
        Pairs found: {matched.length} of {pairs} · Turns: {moves}
      </p>
      {level === "hard" && <p className="text-lg font-semibold">Match the things that go together.</p>}
      <div className={cn("grid w-full max-w-lg gap-3", level === "easy" ? "grid-cols-4" : "grid-cols-3 sm:grid-cols-4")}>
        {deck.map((card, i) => {
          const done = matched.includes(card.pair);
          const up = done || open.includes(i);
          const right = done || (isPair && up);
          const wrong = looking && !isPair && open.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => flip(i)}
              disabled={done}
              aria-label={up ? card.face : `Hidden card ${i + 1}`}
              className={cn(
                "relative flex aspect-square touch-manipulation items-center justify-center rounded-2xl p-1 font-bold",
                card.face.length > 3 ? "text-base sm:text-xl" : "text-3xl sm:text-4xl",
                up ? "game-option is-open" : "game-card-back text-3xl sm:text-4xl",
                right && "is-right",
                wrong && "is-wrong"
              )}
            >
              {up ? card.face : "?"}
              {right && <Check className="absolute right-1 top-1 h-5 w-5" strokeWidth={4} aria-hidden="true" />}
              {wrong && <X className="absolute right-1 top-1 h-5 w-5" strokeWidth={4} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="min-h-7 text-xl font-bold" aria-live="polite">
        {isPair ? "You found a pair! 🎉" : looking ? "Not a pair. Remember where they are!" : ""}
      </p>
    </div>
  );
}
