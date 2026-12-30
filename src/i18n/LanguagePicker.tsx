import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { PICKER_LANGUAGES } from "./languages";
import { setLanguage, useI18n } from "./store";

/** A native select: a long list of options scrolls and searches well on a phone without extra code.
 *  Below sm there is no room for a name in the top bar, so only the icon shows. */
export function LanguagePicker({ className }: { className?: string }) {
  const { lang, t } = useI18n();
  return (
    <label className={cn("relative flex items-center text-muted-foreground", className)}>
      <Languages className="pointer-events-none absolute start-2.5 h-4 w-4 sm:start-2" />
      <select
        value={lang}
        onChange={(e) => void setLanguage(e.target.value)}
        aria-label={t("common.language")}
        className="h-9 w-9 cursor-pointer appearance-none rounded-md border border-border bg-background text-xs font-medium text-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-32 sm:appearance-auto sm:pe-1 sm:ps-7 sm:text-foreground"
      >
        {PICKER_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code} className="bg-popover text-popover-foreground">
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
