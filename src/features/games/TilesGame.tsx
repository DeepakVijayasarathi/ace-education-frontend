import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { answerOf, percent, scramble, tileRound, type Level, type TileGameId } from "./engine";
import { RoundProgress } from "./RoundProgress";

const TILE = "game-option min-h-14 min-w-14 touch-manipulation rounded-xl px-3 py-2 text-2xl font-bold";

export function TilesGame({ game, level, onDone }: { game: TileGameId; level: Level; onDone: (score: number) => void }) {
  const [round] = useState(() => tileRound(game, level).map((puzzle) => ({ puzzle, order: scramble(puzzle) })));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [right, setRight] = useState(0);
  const [shown, setShown] = useState(false);
  const { puzzle, order } = round[index];
  const solution = puzzle.tiles.join(puzzle.joiner);
  const full = picked.length === puzzle.tiles.length;
  const solved = full && answerOf(puzzle, picked) === solution;
  const over = solved || shown;

  const pick = (tile: number) => {
    if (over || full) return;
    const next = [...picked, tile];
    setPicked(next);
    if (next.length < puzzle.tiles.length) return;
    if (answerOf(puzzle, next) === solution) {
      if (misses === 0) setRight((n) => n + 1);
    } else {
      setMisses((n) => n + 1);
    }
  };

  const next = () => {
    if (index + 1 === round.length) return onDone(percent(right, round.length));
    setIndex(index + 1);
    setPicked([]);
    setMisses(0);
    setShown(false);
  };

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <RoundProgress label="Puzzle" at={index + 1} total={round.length} />
      {puzzle.big && <p className="game-prompt rounded-3xl px-8 py-5 text-6xl">{puzzle.big}</p>}
      <p className="text-xl font-semibold">{puzzle.prompt}</p>

      <div
        aria-label="Your answer"
        className={cn(
          "game-answer flex min-h-20 w-full max-w-xl flex-wrap items-center justify-center gap-2 rounded-2xl p-3",
          solved && "is-right",
          full && !solved && "is-wrong"
        )}
      >
        {picked.map((tile, at) => (
          <button
            key={tile}
            type="button"
            disabled={over}
            onClick={() => setPicked(picked.filter((_, i) => i !== at))}
            className={cn(TILE, solved ? "is-right" : "is-open")}
          >
            {puzzle.tiles[tile]}
          </button>
        ))}
        {solved && <Check className="h-9 w-9 text-green-800" strokeWidth={3} aria-hidden="true" />}
        {full && !solved && <X className="h-9 w-9 text-red-700" strokeWidth={3} aria-hidden="true" />}
      </div>

      <div aria-label="Tiles" className="flex max-w-xl flex-wrap justify-center gap-2">
        {order.map((tile) => (
          <button
            key={tile}
            type="button"
            disabled={over || picked.includes(tile)}
            onClick={() => pick(tile)}
            className={cn(TILE, picked.includes(tile) && "is-used")}
          >
            {puzzle.tiles[tile]}
          </button>
        ))}
      </div>

      <p className="min-h-7 text-xl font-bold" role="status">
        {solved ? "Well done! 🎉" : shown ? `The answer is: ${solution}` : full ? "Not quite. Tap a tile to take it back." : ""}
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        {!over && picked.length > 0 && (
          <Button type="button" variant="outline" size="lg" className="h-12 text-base" onClick={() => setPicked([])}>
            Start again
          </Button>
        )}
        {!over && misses >= 2 && (
          <Button type="button" variant="outline" size="lg" className="h-12 text-base" onClick={() => setShown(true)}>
            Show answer
          </Button>
        )}
        {over && (
          <Button type="button" size="lg" className="h-14 px-10 text-lg" onClick={next}>
            {index + 1 === round.length ? "See my score" : "Next"}
          </Button>
        )}
      </div>
    </div>
  );
}
