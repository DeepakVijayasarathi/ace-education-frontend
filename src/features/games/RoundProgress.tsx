/** "Question 3 of 8" with a filling bar in the game's colour. */
export function RoundProgress({ label, at, total }: { label: string; at: number; total: number }) {
  return (
    <div className="w-full max-w-xl">
      <p className="mb-2 text-base font-bold text-foreground">
        {label} {at} of {total}
      </p>
      <div className="game-progress h-3 rounded-full" aria-hidden="true">
        <span style={{ width: `${(at / total) * 100}%` }} />
      </div>
    </div>
  );
}
