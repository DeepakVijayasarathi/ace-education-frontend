import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { drawStroke, touchesInk, type Point, type Stroke } from "./drawing";

type Mark = Stroke & { expiresAt?: number };
type ShareTool = "pen" | "strokeEraser" | "disappearingPen" | "text";
const tools: { id: ShareTool; label: string }[] = [
  { id: "pen", label: "Pen" },
  { id: "strokeEraser", label: "Eraser" },
  { id: "disappearingPen", label: "Disappearing ink" },
  { id: "text", label: "Text box" },
];

/** A shareable window that composites a browser-approved capture and ink into one image. */
export default function AnnotatedShare() {
  const [preview, setPreview] = useState<Window | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState("");
  const [tool, setTool] = useState<ShareTool>("pen");
  const [text, setText] = useState("");
  const capture = useRef<{ window: Window; stream?: MediaStream } | null>(null);
  const marks = useRef<Mark[]>([]);
  const draft = useRef<Stroke | null>(null);
  const lastPoint = useRef<Point | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const serial = useRef(0);

  function reset(session: NonNullable<typeof capture.current>) {
    if (capture.current !== session) return;
    capture.current = null;
    session.stream?.getTracks().forEach(track => track.stop());
    session.window.close();
    marks.current = [];
    draft.current = null;
    lastPoint.current = null;
    setPreview(null);
    setStream(null);
    setSelecting(false);
  }

  useEffect(() => () => {
    const session = capture.current;
    capture.current = null;
    session?.stream?.getTracks().forEach(track => track.stop());
    session?.window.close();
  }, []);

  function openPreview() {
    if (capture.current) {
      capture.current.window.focus();
      return;
    }
    setError("");
    const popup = window.open("", "_blank", "popup,width=1100,height=760");
    if (!popup) {
      setError("Allow pop-ups for this site, then select Annotated share again.");
      return;
    }
    capture.current = { window: popup };
    popup.document.title = "ACE Education (I) Annotated Share";
    popup.document.body.style.margin = "0";
    popup.document.body.style.background = "#111827";
    popup.addEventListener("pagehide", () => {
      const session = capture.current;
      if (session?.window === popup) reset(session);
    }, { once: true });
    setPreview(popup);
  }

  async function selectSource() {
    const session = capture.current;
    if (!session || selecting || session.stream) return;
    setSelecting(true);
    setError("");
    try {
      const selected = await session.window.navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      if (capture.current !== session || session.window.closed) {
        selected.getTracks().forEach(track => track.stop());
        return;
      }
      session.stream = selected;
      selected.getVideoTracks()[0].addEventListener("ended", () => reset(session), { once: true });
      setStream(selected);
    } catch {
      if (capture.current === session) setError("Capture did not start. Select a source to try again.");
    } finally {
      if (capture.current === session) setSelecting(false);
    }
  }

  useEffect(() => {
    const session = capture.current;
    const source = video.current;
    const stage = canvas.current;
    const ctx = stage?.getContext("2d");
    if (!preview || !session || !stream || !source || !stage || !ctx) return;
    source.srcObject = stream;
    let frame = 0;
    const draw = () => {
      if (session.window.closed) {
        reset(session);
        return;
      }
      if (source.videoWidth && source.videoHeight) {
        if (stage.width !== source.videoWidth || stage.height !== source.videoHeight) {
          stage.width = source.videoWidth;
          stage.height = source.videoHeight;
          marks.current = [];
          draft.current = null;
          lastPoint.current = null;
        }
        ctx.clearRect(0, 0, stage.width, stage.height);
        ctx.drawImage(source, 0, 0);
        const now = Date.now();
        marks.current = marks.current.filter(mark => !mark.expiresAt || mark.expiresAt > now);
        for (const mark of marks.current) drawStroke(ctx, mark);
        if (draft.current) drawStroke(ctx, draft.current);
      }
      frame = preview.requestAnimationFrame(draw);
    };
    frame = preview.requestAnimationFrame(draw);
    const watch = window.setInterval(() => {
      if (session.window.closed) reset(session);
    }, 500);
    return () => {
      if (!preview.closed) preview.cancelAnimationFrame(frame);
      window.clearInterval(watch);
      source.srcObject = null;
    };
  }, [preview, stream]);

  function point(event: PointerEvent<HTMLCanvasElement>): Point {
    const stage = event.currentTarget;
    const rect = stage.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * stage.width / rect.width,
      y: (event.clientY - rect.top) * stage.height / rect.height };
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (!video.current?.videoWidth || lastPoint.current) return;
    const at = point(event);
    const stroke = { id: String(++serial.current), tool, points: [at], color: "#ef4444", width: 4 };
    if (tool === "text") {
      if (text.trim()) marks.current.push({ ...stroke, text: text.trim() });
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPoint.current = at;
    if (tool === "strokeEraser") marks.current = marks.current.filter(mark => !touchesInk(mark, at, at, 12));
    else draft.current = stroke;
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const previous = lastPoint.current;
    if (!previous) return;
    const at = point(event);
    if (tool === "strokeEraser") marks.current = marks.current.filter(mark => !touchesInk(mark, previous, at, 12));
    else draft.current?.points.push(at);
    lastPoint.current = at;
  }

  function finish() {
    if (draft.current) marks.current.push({
      ...draft.current,
      expiresAt: draft.current.tool === "disappearingPen" ? Date.now() + 2500 : undefined,
    });
    draft.current = null;
    lastPoint.current = null;
  }

  return (
    <>
      <button type="button" onClick={openPreview} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white">
        {preview ? "Open annotated share" : "Annotated share"}
      </button>
      {error && <span role="status" className="text-xs text-red-200">{error}</span>}
      {preview && createPortal(
        <main style={{ height: "100vh", display: "flex", flexDirection: "column", color: "white", fontFamily: "system-ui" }}>
          <header style={{ padding: "8px 12px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ width: "100%", fontSize: 13 }}>
              {stream ? "In the classroom, select Share screen and choose this window. Draw here."
                : "Choose the content to annotate. Select its tab or window when available."}
            </span>
            {!stream && <button type="button" disabled={selecting} onClick={() => void selectSource()}>
              {selecting ? "Waiting for selection…" : "Choose content"}
            </button>}
            {stream && tools.map(item => (
              <button type="button" key={item.id} aria-pressed={tool === item.id}
                style={{ fontWeight: tool === item.id ? "bold" : "normal" }} onClick={() => setTool(item.id)}>
                {item.label}
              </button>
            ))}
            {tool === "text" && <input aria-label="Annotation text" placeholder="Type text, then click the preview"
              value={text} maxLength={200} onChange={event => setText(event.target.value)} />}
            <button type="button" onClick={() => { if (capture.current) reset(capture.current); }}>Close preview</button>
          </header>
          <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: "grid", placeItems: "center", overflow: "hidden" }}>
            <video ref={video} muted autoPlay playsInline style={{ display: "none" }} />
            <canvas ref={canvas} aria-label="Annotate captured screen" style={{ display: "block", maxWidth: "100%", maxHeight: "100%", touchAction: "none", cursor: "crosshair" }}
              onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} />
          </div>
        </main>, preview.document.body
      )}
    </>
  );
}
