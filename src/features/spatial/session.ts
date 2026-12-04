/** Page-lifetime drafts. Never backed by local/sessionStorage: reload starts fresh. */
const drafts = new Map<string, unknown>();
const listeners = new Set<() => void>();
let revision = 0;
let cleaned = false;
export function cleanObsoleteDrafts(
  storage?: Pick<Storage, "length" | "key" | "removeItem">,
) {
  try {
    const target = storage ?? localStorage;
    const keys: string[] = [];
    for (let i = 0; i < target.length; i++) {
      const key = target.key(i);
      if (
        key &&
        (/^ruang:(fit-draft|doorway-draft|space-checkpoint):v1:/.test(key) ||
          key === "ruang:comparison-draft:v1")
      )
        keys.push(key);
    }
    keys.forEach((key) => target.removeItem(key));
  } catch {
    /* Memory drafts also work when browser storage is disabled. */
  }
}
export function readSession<T>(key: string): T | undefined {
  if (!cleaned && typeof window !== "undefined") {
    cleaned = true;
    cleanObsoleteDrafts();
  }
  return drafts.get(key) as T | undefined;
}
export function writeSession<T>(key: string, value: T) {
  drafts.set(key, value);
}
export function removeSession(key: string) {
  drafts.delete(key);
}
export function sessionRevision() {
  return revision;
}
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function startFreshSession() {
  drafts.clear();
  revision++;
  cleanObsoleteDrafts();
  listeners.forEach((listener) => listener());
}
/** A durable route flag represents an explicit request to edit saved facts, not drafts. */
export function savedPlanPath(path: string) {
  const [base, hash] = path.split("#");
  const url = new URL(base, "https://ruang.local");
  url.searchParams.set("resume", "true");
  return url.pathname + url.search + (hash ? "#" + hash : "");
}
