/**
 * Turns a Zoom web link (…/s/<id>?zak= to host, …/j/<id>?pwd= to join) into one that opens the
 * installed Zoom app. Null for any other link, such as Google Meet.
 */
export function zoomAppLink(webUrl: string, mobile = /Android|iPhone|iPad/i.test(navigator.userAgent)): string | null {
  const url = new URL(webUrl);
  if (!/(^|\.)zoom\.(us|com)$/.test(url.hostname)) return null;
  const match = url.pathname.match(/^\/(s|j)\/(\d+)$/);
  if (!match) return null;
  const [, kind, id] = match;
  const query = new URLSearchParams({ confno: id });
  const key = kind === "s" ? "zak" : "pwd";
  const value = url.searchParams.get(key);
  if (value) query.set(key, value);
  return `${mobile ? "zoomus" : "zoommtg"}://${url.host}/${kind === "s" ? "start" : "join"}?${query}`;
}
