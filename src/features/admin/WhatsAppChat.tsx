import { Reply } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChatLine {
  from: "ace" | "parent";
  text: string;
  footer?: string;
  buttons?: string[];
}

/** A phone-style WhatsApp chat, used to show how messages will look. */
export function WhatsAppChat({ lines, testId }: { lines: ChatLine[]; testId?: string }) {
  return (
    <ul className="flex flex-col gap-2 rounded-2xl bg-[#efe7dd] p-4 dark:bg-[#0b141a]" data-testid={testId}>
      {lines.map((line, index) => (
        <li key={index} className={cn("max-w-[90%] text-sm text-[#111b21] dark:text-[#e9edef]", line.from === "parent" && "self-end")}>
          <span className="sr-only">{line.from === "ace" ? "ACE:" : "Parent:"}</span>
          <div className={cn(
            "whitespace-pre-wrap break-words rounded-xl p-3 shadow-soft",
            line.from === "ace" ? "rounded-tl-none bg-white dark:bg-[#202c33]" : "rounded-tr-none bg-[#d9fdd3] dark:bg-[#005c4b]"
          )}>
            {line.text}
            {line.footer && <p className="mt-1.5 text-xs text-[#54656f] dark:text-[#a6b3ba]">{line.footer}</p>}
          </div>
          {line.buttons?.map((button) => (
            <div key={button} className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 font-semibold text-[#00695c] shadow-soft dark:bg-[#202c33] dark:text-[#53bdeb]">
              <Reply className="h-3.5 w-3.5" aria-hidden />{button}
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
