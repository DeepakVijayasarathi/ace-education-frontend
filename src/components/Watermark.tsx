/** The reader's name laid over a picture or video. The parent element must be `relative`. */
export function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex select-none flex-col justify-around overflow-hidden text-center text-sm font-semibold text-white/35 mix-blend-difference">
      <span className="-rotate-12 self-start pl-6">{text}</span>
      <span className="-rotate-12">{text}</span>
      <span className="-rotate-12 self-end pr-6">{text}</span>
    </div>
  );
}
