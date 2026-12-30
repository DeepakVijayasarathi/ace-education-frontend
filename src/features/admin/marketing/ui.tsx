import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Inbox, Loader2, X, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { formatDate } from "@/lib/utils";

/** Markup and class names match the styles in marketing.css. */

export const Pill = ({ tone = "gray", children }: { tone?: string; children: ReactNode }) => <span className={`pill ${tone}`}>{children}</span>;

export const Card = ({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card-a">
    {(title || action) && (
      <header>
        <h3>{title}</h3>
        {action}
      </header>
    )}
    {children}
  </section>
);

export const Empty = ({ icon = Inbox, title, description }: { icon?: LucideIcon; title: string; description?: string }) => (
  <EmptyState icon={icon} title={title} description={description} className="px-4 py-8" />
);

export const Loading = () => <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />;

export const Stat = ({ icon, label, value, sub, tone }: { icon: ReactNode; label: string; value: ReactNode; sub?: string; tone?: string }) => (
  <div className={`stat ${tone ?? ""}`}>
    <span>
      <i aria-hidden="true">{icon}</i>
      {label}
    </span>
    <b>{value}</b>
    {sub && <small>{sub}</small>}
  </div>
);

/** Side panel. The portal sits outside the page, so it carries the `mk` class itself. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <div className="mk mk-portal">
          {/* The panel sits inside the backdrop: the backdrop positions it. */}
          <Dialog.Overlay className="drawer-bg">
            <Dialog.Content className="drawer" aria-describedby={undefined}>
              <header>
                <Dialog.Title asChild>
                  <h3>{title}</h3>
                </Dialog.Title>
                <Dialog.Close className="x" aria-label="Close">
                  <X size={18} />
                </Dialog.Close>
              </header>
              <div className="drawer-body">{children}</div>
            </Dialog.Content>
          </Dialog.Overlay>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Column chart with a scale, a summary and each value on hover. */
export function Bars({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { label: "", value: 0 });
  // Four equal steps, so every gridline is a whole number.
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 250, 500, 1000, 2500].find((n) => n * 4 >= peak.value) ?? Math.ceil(peak.value / 4);
  const max = step * 4;
  const every = Math.max(1, Math.ceil(data.length / 6));
  const short = (day: string) => formatDate(day).replace(/ \d{4}$/, "");
  const summary: [string, string | number][] = [
    ["Total", total],
    ["Average", data.length ? (total / data.length).toFixed(1) : 0],
    ["Busiest", peak.value ? `${short(peak.label)} · ${peak.value}` : "—"],
  ];

  return (
    <figure className="chart">
      <dl className="chart-sum">
        {summary.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="chart-body" style={{ height: 190 }} role="img" aria-label={`Column chart, ${total} in total`}>
        <div className="chart-y">{[4, 3, 2, 1, 0].map((n) => <span key={n}>{n * step}</span>)}</div>
        <div className="chart-plot">
          <div className="chart-grid">{[4, 3, 2, 1, 0].map((n) => <i key={n} />)}</div>
          <div className={`chart-cols ${data.length > 45 ? "dense" : ""}`}>
            {data.map((d, i) => (
              <div key={d.label} className={`chart-col ${i < data.length / 6 ? "first" : i > (data.length * 5) / 6 ? "last" : ""}`}>
                {d.value > 0 && <u className={d === peak ? "top" : ""} style={{ height: `${(d.value / max) * 100}%` }} />}
                <span>
                  <b>{d.value}</b>
                  {short(d.label)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        {data.map((d, i) => <span key={d.label}>{(data.length - 1 - i) % every === 0 ? <em>{short(d.label)}</em> : null}</span>)}
      </div>
    </figure>
  );
}
