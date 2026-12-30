/** Equal monthly parts from `firstDue`; the last one takes the leftover paise so they add up exactly. */
export function splitEvenly(total: number, count: number, firstDue: string): { dueDate: string; amount: number }[] {
  const cents = Math.round(total * 100);
  const each = Math.floor(cents / count);
  const [y, m, d] = firstDue.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    // The 31st in a shorter month falls on its last day.
    const last = new Date(Date.UTC(y, m - 1 + i + 1, 0)).getUTCDate();
    const dueDate = new Date(Date.UTC(y, m - 1 + i, Math.min(d, last))).toISOString().slice(0, 10);
    return { dueDate, amount: (i === count - 1 ? cents - each * (count - 1) : each) / 100 };
  });
}
