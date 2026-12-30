import { useEffect, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { choiceRound, correctAnswer, percent, type ChoiceGameId, type Level } from "./engine";
import { RoundProgress } from "./RoundProgress";

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

function speak(text: string) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-GB";
  utterance.rate = 0.85;
  window.speechSynthesis.speak(utterance);
}

export function ChoiceGame({ game, level, onDone }: { game: ChoiceGameId; level: Level; onDone: (score: number) => void }) {
  const [round] = useState(() => choiceRound(game, level));
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [right, setRight] = useState(0);
  const [flashing, setFlashing] = useState(true);
  /** Bumped by "Show again" to restart the flash timer. */
  const [flashRun, setFlashRun] = useState(0);
  const q = round[index];
  const answer = correctAnswer(game, level, q);

  useEffect(() => {
    if (!q.flash) return;
    setFlashing(true);
    const timer = setTimeout(() => setFlashing(false), level === "easy" ? 2000 : 1000);
    return () => clearTimeout(timer);
  }, [q.flash, level, flashRun]);

  const pick = (option: string) => {
    if (solved) return;
    if (option === answer) {
      setSolved(true);
      if (wrong.length === 0) setRight((n) => n + 1);
    } else if (!wrong.includes(option)) {
      setWrong([...wrong, option]);
    }
  };

  const next = () => {
    if (index + 1 === round.length) return onDone(percent(right, round.length));
    setIndex(index + 1);
    setWrong([]);
    setSolved(false);
    setFlashing(true);
  };

  const hidden = !!q.flash && flashing;

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <RoundProgress label="Question" at={index + 1} total={round.length} />
      {q.passage && <p className="game-prompt max-w-xl rounded-2xl p-5 text-left text-lg leading-relaxed">{q.passage}</p>}
      <p className="text-xl font-semibold">{q.flash && flashing ? "Look at the word!" : q.prompt}</p>
      {q.big && <p className="game-prompt w-full max-w-xl whitespace-pre-wrap rounded-2xl px-4 py-6 text-3xl font-bold sm:text-5xl">{q.big}</p>}
      {q.flash && (
        <p className="game-prompt w-full max-w-xl rounded-2xl px-4 py-6 text-4xl font-bold sm:text-5xl" data-testid="flash">
          {flashing || solved ? q.flash : "• • •"}
        </p>
      )}
      <div className="flex gap-3 empty:hidden">
        {q.say && canSpeak() && (
          <Button type="button" variant="outline" size="lg" className="h-12 text-base" onClick={() => speak(q.say!)}>
            <Volume2 /> Hear it
          </Button>
        )}
        {q.flash && !flashing && !solved && (
          <Button type="button" variant="outline" size="lg" className="h-12 text-base" onClick={() => setFlashRun((n) => n + 1)}>
            Show again
          </Button>
        )}
      </div>
      {!hidden && (
        <div className={cn("grid w-full max-w-2xl grid-cols-1 gap-3", q.options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {q.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => pick(option)}
              aria-disabled={solved || wrong.includes(option)}
              className={cn(
                "game-option flex min-h-[4.5rem] touch-manipulation items-center justify-center gap-2 rounded-2xl px-4 py-3 font-bold",
                option.length > 14 ? "text-lg leading-snug" : "text-2xl",
                solved && option === answer && "is-right",
                wrong.includes(option) && "is-wrong"
              )}
            >
              {solved && option === answer && <Check className="h-7 w-7 shrink-0" strokeWidth={3} aria-hidden="true" />}
              {wrong.includes(option) && <X className="h-7 w-7 shrink-0" strokeWidth={3} aria-hidden="true" />}
              <span className={cn(wrong.includes(option) && "line-through")}>{option}</span>
            </button>
          ))}
        </div>
      )}
      <p className="min-h-7 text-xl font-bold" role="status">
        {solved ? "Well done! 🎉" : wrong.length ? "Not quite, try another one." : ""}
      </p>
      {solved && (
        <Button type="button" size="lg" className="h-14 px-10 text-lg" onClick={next}>
          {index + 1 === round.length ? "See my score" : "Next"}
        </Button>
      )}
    </div>
  );
}
