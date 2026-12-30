/**
 * Reads a book or worksheet on screen: pages drawn to canvas, no toolbar and no save menu.
 * It makes casual copying awkward and marks who was reading; it cannot stop a screenshot.
 */
import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Loader2 } from "lucide-react";
import { viewParentResource } from "@/api/parentPortal";
import { userMessage } from "@/lib/api";
import { Watermark } from "./Watermark";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
const MAX_PAGES = 150;

export default function ProtectedViewer({ resourceId, reader }: { resourceId: string; reader: string }) {
  const pages = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let url = "";
    const host = pages.current;
    (async () => {
      try {
        const blob = await viewParentResource(resourceId);
        if (cancelled) return;
        if (blob.type.startsWith("image/")) {
          url = URL.createObjectURL(blob);
          setImage(url);
        } else {
          const document_ = await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
          for (let n = 1; n <= Math.min(document_.numPages, MAX_PAGES) && !cancelled; n++) {
            const page = await document_.getPage(n);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.className = "h-auto w-full rounded bg-white shadow";
            canvas.setAttribute("aria-label", `Page ${n}`);
            await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
            if (cancelled) return;
            host?.appendChild(canvas);
            setLoading(false);
          }
        }
      } catch (e) {
        if (!cancelled) setError(userMessage(e, "Could not open this file."));
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      host?.replaceChildren();
      setImage(null);
    };
  }, [resourceId]);

  return (
    <div className="max-h-[65dvh] select-none overflow-y-auto rounded-xl bg-muted/60 p-2" onContextMenu={(e) => e.preventDefault()}>
      {loading && <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin" aria-label="Loading" />}
      {error && <p className="p-4 text-sm font-medium text-destructive">{error}</p>}
      <div ref={pages} className="flex flex-col gap-2" />
      {image && (
        <div className="relative">
          <img src={image} alt="" draggable={false} className="h-auto w-full rounded" />
          <Watermark text={reader} />
        </div>
      )}
    </div>
  );
}
