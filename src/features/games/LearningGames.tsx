/** Learning games hub and play screen, shared by the parent and student portals. */
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Star } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { MultiChildSwitcher } from "@/components/MultiChildSwitcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TONE_COUNT } from "@/lib/pageTone";
import { useSession } from "@/state/session";
import { cn } from "@/lib/utils";
import { ChoiceGame } from "./ChoiceGame";
import { TilesGame } from "./TilesGame";
import { MemoryGame } from "./MemoryGame";
import { GAMES, LEVELS, loadBest, saveBest, scoreKey, starsFor, type BestScores, type GameInfo, type Level } from "./engine";
import "./games.css";

/** Every game keeps its own colour, on the hub and while playing. */
const toneOf = (game: GameInfo) => GAMES.indexOf(game) % TONE_COUNT;
/** Green for Easy, orange for Challenge (see [data-tone] in index.css). */
const LEVEL_TONE: Record<Level, number> = { easy: 5, hard: 4 };

function Stars({ score, className = "h-5 w-5" }: { score: number; className?: string }) {
  const stars = starsFor(score);
  return (
    <span role="img" className="inline-flex gap-0.5" aria-label={`${stars} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star key={n} className={cn(className, n <= stars ? "fill-[#ffd24a] text-[#ffd24a]" : "opacity-60")} />
      ))}
    </span>
  );
}

export default function LearningGames() {
  const { role, activeChildId, userName, children } = useSession();
  // A parent (including the "student view" preview) keeps scores per selected child.
  const childKey = role === "parent" ? activeChildId || "me" : `student:${userName}`;
  const [params, setParams] = useSearchParams();
  const game = GAMES.find((g) => g.id === params.get("game"));
  const level = LEVELS.find((l) => l.id === params.get("level"))?.id;

  return (
    <div className="flex flex-col gap-6">
      {game && level ? (
        <Play
          key={`${childKey}.${game.id}.${level}`}
          childKey={childKey}
          game={game}
          level={level}
          onExit={() => setParams({})}
        />
      ) : (
        <>
          <PageHeader eyebrow="Practice" title="Learning Games" description="Pick a game and a level. Best scores are saved on this device." />
          {role === "parent" && children.length > 1 && <MultiChildSwitcher />}
          <Hub best={loadBest(childKey)} onPlay={(g, l) => setParams({ game: g, level: l })} />
        </>
      )}
    </div>
  );
}

function Hub({ best, onPlay }: { best: BestScores; onPlay: (game: string, level: Level) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {GAMES.map((game) => (
        <Card key={game.id} data-tone={toneOf(game)} className="tone-soft">
          <CardContent className="flex h-full flex-col justify-between gap-4 pt-5">
            <div className="flex items-center gap-3">
              <span className="tone-solid flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl shadow-md" aria-hidden>
                {game.icon}
              </span>
              <div>
                <h2 className="text-xl font-bold leading-tight">{game.title}</h2>
                <p className="text-base font-medium">{game.blurb}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pb-1">
              {LEVELS.map((l) => {
                const score = best[scoreKey(game.id, l.id)];
                return (
                  <button
                    key={l.id}
                    data-tone={LEVEL_TONE[l.id]}
                    type="button"
                    onClick={() => onPlay(game.id, l.id)}
                    aria-label={`Play ${game.title}, ${l.label}`}
                    className="game-level flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl p-2"
                  >
                    <span className="text-lg font-bold leading-tight">{l.label}</span>
                    <span className="text-sm font-semibold">{l.ages}</span>
                    {score === undefined ? <span className="text-sm font-semibold">Not played yet</span> : <Stars score={score} />}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Play({ childKey, game, level, onExit }: { childKey: string; game: GameInfo; level: Level; onExit: () => void }) {
  const [result, setResult] = useState<{ score: number; best: number } | null>(null);
  const [run, setRun] = useState(0);

  const done = useCallback(
    (score: number) => setResult({ score, best: saveBest(childKey, game.id, level, score)[scoreKey(game.id, level)] }),
    [childKey, game.id, level]
  );

  return (
    <div data-tone={toneOf(game)}>
      <div className="page-banner mb-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Button type="button" variant="outline" size="lg" className="h-12 text-base text-foreground sm:order-last sm:ml-auto" onClick={onExit}>
          <ArrowLeft /> All games
        </Button>
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-4xl" aria-hidden>
            {game.icon}
          </span>
          <div>
            <h1 className="text-2xl font-bold">{game.title}</h1>
            <span className="page-banner-chip mt-1 inline-block rounded-full px-3 py-0.5 text-sm font-bold">
              {LEVELS.find((l) => l.id === level)!.label}
            </span>
          </div>
        </div>
      </div>
      <Card className="game-stage">
        <CardContent className="pt-6">
          {result ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <p className="text-3xl font-bold">{result.score >= 60 ? "Great job! 🎉" : "Good try! Keep practising."}</p>
              <span className="rounded-full bg-[#4c1d95] px-6 py-3 text-white">
                <Stars score={result.score} className="h-10 w-10" />
              </span>
              <p className="text-xl font-bold">Score: {result.score}%</p>
              <p className="text-base text-muted-foreground">Best score: {result.best}%</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  size="lg"
                  className="h-14 px-8 text-lg"
                  onClick={() => {
                    setResult(null);
                    setRun((n) => n + 1);
                  }}
                >
                  Play again
                </Button>
                <Button type="button" size="lg" variant="outline" className="h-14 px-8 text-lg" onClick={onExit}>
                  Choose another game
                </Button>
              </div>
            </div>
          ) : game.engine === "choice" ? (
            <ChoiceGame key={run} game={game.id} level={level} onDone={done} />
          ) : game.engine === "tiles" ? (
            <TilesGame key={run} game={game.id} level={level} onDone={done} />
          ) : (
            <MemoryGame key={run} level={level} onDone={done} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
