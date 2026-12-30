import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { playTestTone } from "@/lib/sounds";
import { CLASS_SOUND_TIPS, DEVICE_SOUND_TIPS, nextSoundCheckStep, type SoundCheckStep } from "./soundCheck";

export type Speaker = { deviceId: string; label: string };

/**
 * "Can't hear?" help for children and parents: a test beep, then the fixes that match the answer.
 * Speakers can be picked only where the browser lists them (laptops/desktops in Chrome or Edge).
 */
export default function SoundCheckDialog({
  open,
  onOpenChange,
  inClass,
  getSpeakers,
  onPickSpeaker,
  onRefresh,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** False before the class has started (waiting screen): only the device check applies. */
  inClass: boolean;
  getSpeakers?: () => Promise<Speaker[]>;
  onPickSpeaker?: (speaker: Speaker) => void;
  onRefresh?: () => void;
}) {
  const [step, setStep] = useState<SoundCheckStep>("start");
  const [noSound, setNoSound] = useState(false);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [picked, setPicked] = useState("");
  // The parent re-renders often (timers, roster); read the latest callback without re-listing speakers.
  const getSpeakersRef = useRef(getSpeakers);
  getSpeakersRef.current = getSpeakers;

  useEffect(() => {
    if (!open) {
      setStep("start");
      setNoSound(false);
      return;
    }
    let cancelled = false;
    getSpeakersRef.current?.()
      .then((list) => {
        if (!cancelled) setSpeakers(list.filter((s) => s.deviceId && s.label));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open]);

  function play() {
    if (!playTestTone()) setNoSound(true);
    setStep((s) => nextSoundCheckStep(s, "played"));
  }

  const tips = step === "device" ? DEVICE_SOUND_TIPS : step === "class" ? CLASS_SOUND_TIPS : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-brand-amber" />
            {inClass ? "Can't hear the teacher?" : "Check your sound"}
          </DialogTitle>
          <DialogDescription>
            {step === "start" && "Tap the button below and listen for 3 beeps."}
            {step === "asked" && (noSound ? "This browser couldn't play the test sound." : "Did you hear 3 beeps?")}
            {step === "device" && "Your device's sound is off or going somewhere else. Try these, then test again:"}
            {step === "class" &&
              (inClass ? "Your speakers work. Let's get the class sound playing:" : "Your sound is working. You're ready for class.")}
          </DialogDescription>
        </DialogHeader>

        {step === "class" && !inClass && (
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-600">
            <CheckCircle2 className="h-4 w-4" /> Sound check passed
          </p>
        )}

        {tips && (step === "device" || inClass) && (
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        )}

        {speakers.length > 1 && step !== "start" && (
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">Play sound through</span>
            <select
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={picked}
              onChange={(e) => {
                const s = speakers.find((x) => x.deviceId === e.target.value);
                setPicked(e.target.value);
                if (s) onPickSpeaker?.(s);
              }}
            >
              <option value="">Choose a speaker…</option>
              {speakers.map((s) => (
                <option key={s.deviceId} value={s.deviceId}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          {step === "start" && <Button onClick={play}>Play test sound</Button>}
          {step === "asked" && (
            <>
              <Button variant="outline" onClick={() => setStep((s) => nextSoundCheckStep(s, "not-heard"))}>
                No
              </Button>
              {!noSound && <Button onClick={() => setStep((s) => nextSoundCheckStep(s, "heard"))}>Yes, I heard it</Button>}
            </>
          )}
          {(step === "device" || step === "class") && (
            <>
              <Button variant="outline" onClick={() => setStep((s) => nextSoundCheckStep(s, "again"))}>
                Test again
              </Button>
              {step === "class" && inClass && onRefresh ? (
                <Button onClick={onRefresh}>Refresh class</Button>
              ) : (
                <Button onClick={() => onOpenChange(false)}>Done</Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
